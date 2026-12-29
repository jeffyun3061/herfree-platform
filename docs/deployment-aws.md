# Herfree — AWS 배포 가이드

## 현재 배포 기준 — 2026-10-24

Amplify + 기존 EC2의 API·로컬 MySQL을 유지한다. 새 RDS나 서버를 만들지 않는다.
정식 경로는 `docker-compose.release.yml` + `docker-compose.release-local-db.yml`이다.
`docker-compose.prod.yml`, `deploy-vps.sh`는 과거 참고 경로이며 현재 배포에 쓰지 않는다.

- MySQL 호스트 포트 미공개·내부 Docker 네트워크, 별도 암호화 EBS와 S3 백업을 유지한다.
- 로컬 DB 연결은 `sslMode=REQUIRED`와 DB의 TLS 강제를 검증한다. 이것은 RDS의 서버 인증서/호스트
  검증과 동일하지 않다. RDS 복구가 필요한 경우에만 `VERIFY_IDENTITY`와 CA truststore를 적용한다.
- Secrets Manager에서 환경 파일을 생성하며 파일 권한 600, 건강정보 암호화 키와 별도 MFA 키,
  `ADMIN_MFA_REQUIRED=true`를 검사한다. 키 원문·회원 데이터는 로그나 CI artifact에 저장하지 않는다.
- 6시간 백업과 8/32/15일 보관·일일 EBS 7개를 유지한다. RPO 목표는 백업 성공 전제 최대 6시간이며
  PITR 지원으로 설명하지 않는다. 실제 복원·키 복구·RTO 4시간은 훈련으로 확인한다.

배포 순서:

1. 후보 CI·CodeQL·실제 MySQL 검사 통과와 현재 환경/마이그레이션 이력을 확인한다.
2. 후보를 `develop`에서 검증한다. Amplify의 정확한 SHA 성공 빌드 이후 `Release backend`의
   `target=staging`을 실행하고 실제 권한·MFA·회원 흐름·복원 검증 및 정리/중지를 확인한다.
3. 화면·증적·미통과 항목과 비용을 사용자에게 보여준 뒤 **운영 적용 승인을 받는다**.
4. 승인 후 `main` 병합으로 생긴 정확한 SHA도 staging 검증을 거쳐야 한다. production은
   `staging-passed-<main SHA>`가 가리키는 동일 digest를 재사용하며 이미지를 다시 빌드하지 않는다.
5. 배포 전 백업 본체·체크섬·완료 마커·복구 키 버전을 확인하고 배포한다. 장애 시 직전 정상
   이미지로 복구하고 MFA 보호를 재확인한다. 적용된 Flyway 파일을 수정하거나 repair하지 않는다.

실행 문서: [스테이징](staging-operations.md), [배포·복구](release-runbook.md),
[현재 런타임](cost-optimized-runtime.md), [운영 개선](operations-improvements.md),
[검토 증적](preproduction-review-2026-10-23.md).

## 과거 구축 참고 기록 — 아래 절차는 현재 배포에 사용하지 않음

아래 초기 구성안·금액·명령은 변경 이력 확인용이다. 현재 비용, RDS 필수 여부, 실제 배포 성공의
근거로 사용하지 않는다. 현재 운영 기준은 위 절차와 연결된 실행 문서를 따른다.

> **운영 기준(중요):** 질병·건강정보가 포함된 staging/production은 `docker-compose.release.yml` + private RDS + Secrets Manager 경로만 사용한다. `docker-compose.prod.yml`, `deploy-vps.sh`, Docker MySQL은 legacy/reference 경로이며 실서비스 공개에 사용하지 않는다. release env에는 `HEALTH_DATA_ENCRYPTION_KEY`가 필수이고 RDS JDBC URL의 `sslMode=VERIFY_IDENTITY` 및 truststore 검증을 유지한다.

운영 배포 순서는 `render-release-env.sh <env>` → `validate-release-env.sh <env> <env-file>` → digest가 고정된 `deploy-release.sh`이다. staging에서 통과한 동일 digest만 production으로 승격한다.

## 0. AWS 아키텍처 (권장 2안)

### A안 — 런칭 초기 (월 ~3~5만 원, 트래픽 일 400 이하)

```
[Browser]
    │
    ├─────────────────────────────┐
    ▼                             ▼
[Amplify — Next.js]          [S3 버킷]
  /api → API_REWRITE_TARGET     게시글 이미지
    │
    ▼ HTTPS api.도메인
[EC2 t3.small — Ubuntu]
  Nginx :443 → Docker Spring :8080 → Docker MySQL 8
  IAM Role → S3 PutObject (키 불필요)
```

- **프론트:** AWS Amplify Hosting (`frontend/`)
- **API+DB:** EC2 1대 + 기존 `docker-compose.prod.yml`
- **이미지:** S3 (`infra/aws/README.md`)

### B안 — 확장 (일 400+ 지속, 월 ~8~15만 원)

```
[Amplify] → [EC2 API only] → [RDS MySQL 8]
                ↓
           [S3 + CloudFront(선택)]
```

- **DB:** RDS로 분리 → `docker-compose.aws-api.yml` 사용
- **EC2:** API 컨테이너만, MySQL 컨테이너 제거

---

## 1. 배포 순서 (체크리스트)

| # | 단계 | 예상 | ☐ |
|---|------|------|---|
| 1 | AWS 계정·결제·IAM 사용자(또는 SSO) | 30분 | ☐ |
| 2 | **S3** 버킷 + IAM 정책 | 20분 | ☐ |
| 3 | **EC2** 생성 + 보안 그룹 + Elastic IP | 30분 | ☐ |
| 4 | EC2에 Docker·Nginx·앱 배포 | 1시간 | ☐ |
| 5 | **Route 53** + **ACM** SSL (`api.도메인`) | 30분 | ☐ |
| 6 | **Amplify** 프론트 연결 + env | 30분 | ☐ |
| 7 | SUPER_ADMIN 시드 + 스모크 테스트 | 30분 | ☐ |
| 8 | **타임존·시간 정책** 적용 (아래 §3.6) | 15분 | ☐ |
| 9 | **SMTP** 비밀번호 재설정 메일 (아래 §3.7) | 20분 | ☐ |
| 10 | (선택) RDS 전환 | 2시간 | ☐ |

**로컬 선행:** [launch-qa-checklist.md](./launch-qa-checklist.md) 완료 후 배포.

---

## 2. S3 (이미지)

`infra/aws/README.md` 그대로 진행.

| 항목 | prod 예시 |
|------|-----------|
| 버킷 | `herfree-prod-uploads` |
| 리전 | `ap-northeast-2` |
| IAM | `infra/aws/s3-iam-policy.json` → EC2 **인스턴스 역할**에 연결 (키 파일 불필요) |

`.env.prod`에서 `S3_ACCESS_KEY` / `S3_SECRET_KEY`는 **비워 두고** IAM Role 사용 권장.

---

## 3. EC2 (API + MySQL — A안)

### 3.1 인스턴스

| 항목 | 권장 |
|------|------|
| AMI | Ubuntu 22.04 LTS |
| 타입 | **t3.small** (2 vCPU, 2GB) — Spring+MySQL 최소 |
| 디스크 | 30GB gp3 |
| Elastic IP | 1개 고정 (도메인 연결용) |

### 3.2 보안 그룹

| 방향 | 포트 | 소스 | 용도 |
|------|------|------|------|
| Inbound | 22 | **내 IP만** | SSH |
| Inbound | 80 | 0.0.0.0/0 | HTTP → certbot/Nginx redirect |
| Inbound | 443 | 0.0.0.0/0 | HTTPS API |
| Inbound | 3306 | — | **열지 않음** (MySQL은 Docker 내부만) |
| Inbound | 8080 | — | **열지 않음** (127.0.0.1 바인딩) |

### 3.3 IAM 역할 (EC2)

EC2 생성 시 **IAM Role** 부여:

- `AmazonSSMManagedInstanceCore` (선택, Session Manager SSH 대체)
- 커스텀 정책: `infra/aws/s3-iam-policy.json` (버킷명 치환)

### 3.4 서버 초기 세팅

```bash
# EC2 SSH 접속 후
git clone https://github.com/YOUR_ORG/herfree-platform.git
cd herfree-platform
chmod +x infra/scripts/ec2-bootstrap.sh infra/scripts/deploy-vps.sh
./infra/scripts/ec2-bootstrap.sh
```

`.env.prod` 작성:

```bash
cp .env.prod.example .env.prod
# 편집: MYSQL_*, JWT_SECRET, CORS_ALLOWED_ORIGINS, S3_BUCKET
# CORS_ALLOWED_ORIGINS = Amplify production URL (예: https://main.xxxxx.amplifyapp.com)
# TRUSTED_PROXY_CIDRS = Nginx가 같은 EC2면 127.0.0.1/32, ALB 뒤면 ALB 서브넷 CIDR만 지정 (0.0.0.0/0 금지)
# S3 키는 IAM Role 사용 시 비움
./infra/scripts/deploy-vps.sh
```

### 3.5 Nginx + SSL

```bash
sudo cp infra/nginx/herfree.conf /etc/nginx/sites-available/herfree-api
sudo ln -sf /etc/nginx/sites-available/herfree-api /etc/nginx/sites-enabled/
# server_name 을 api.실제도메인 으로 수정
sudo certbot --nginx -d api.실제도메인
sudo nginx -t && sudo systemctl reload nginx
```

헬스 확인: `curl -s https://api.실제도메인/actuator/health`

### 3.6 타임존·시간 정책 (필수)

Herfree는 **DB·API 타임스탬프는 UTC**, **운영자·일지 달력 날짜는 KST** 로 분리한다.

| 대상 | 설정 | 값 |
|------|------|-----|
| EC2 **호스트** (SSH·cron·로그 가독성) | `/etc/timezone` 또는 `timedatectl` | `Asia/Seoul` |
| API **Docker 컨테이너** | `TZ` + JVM | `UTC` (`-Duser.timezone=UTC`) |
| MySQL **컨테이너** (A안) | `TZ` | `UTC` |
| JDBC URL | `serverTimezone` | `UTC` |
| 개인일지 `record_date` | 앱 코드 `AppTimeZone.todayKst()` | KST 달력 날짜 (DB `DATE`) |

**EC2 호스트 KST 고정 (배포 직후 1회):**

```bash
sudo timedatectl set-timezone Asia/Seoul
timedatectl   # Time zone: Asia/Seoul 확인
```

**API·DB는 UTC** — `docker-compose.prod.yml` / `docker-compose.aws-api.yml` / `.env.prod` 에 이미 반영됨.  
기존 DB가 KST 벽시계로 쌓였다면 Flyway `V27__migrate_timestamps_to_utc.sql` 이 자동 적용된다. **배포 전 mysqldump 백업 필수.**

API 응답 `createdAt` 등은 ISO-8601 UTC (`…Z`) — 프론트는 브라우저 로컬(KST)로 표시.

### 3.7 SMTP (비밀번호 재설정, 필수)

운영에서 `APP_MAIL_MODE=console` 이면 재설정 요청은 안전하게 실패한다. 실제 서비스에서는 반드시 SMTP를 설정하고 수신 테스트를 통과시킨다.

| 환경변수 | 예시 (AWS SES SMTP) |
|----------|---------------------|
| `APP_MAIL_MODE` | `smtp` |
| `APP_MAIL_FROM` | `herpfree3@gmail.com` (Gmail SMTP 또는 SES 검증 발신 주소) |
| `SPRING_MAIL_HOST` | `email-smtp.ap-northeast-2.amazonaws.com` |
| `SPRING_MAIL_PORT` | `587` |
| `SPRING_MAIL_USERNAME` | SES SMTP 사용자 |
| `SPRING_MAIL_PASSWORD` | SES SMTP 비밀번호 |
| `PASSWORD_RESET_FRONTEND_BASE_URL` | `https://www.herpfree.co.kr` (프로덕션 프론트 URL) |

`.env.prod` 에 값을 채운 뒤 `docker compose` 재기동. 배포 후 **비밀번호 찾기** 1회로 실제 수신을 확인한다.

---

## 4. Amplify (프론트)

| 설정 | 값 |
|------|-----|
| Repository | GitHub `herfree-platform` |
| Branch | `main` |
| Root directory | `frontend` |
| Build | `npm ci && npm run build` |
| Node | 20 |

**Environment variables (Production):**

| 변수 | 값 |
|------|-----|
| `API_REWRITE_TARGET` | `https://api.실제도메인` (끝 `/` 없음) |
| `NEXT_PUBLIC_API_URL` | **비움** |
| `NEXT_PUBLIC_OAUTH_REDIRECT_ORIGIN` | 실제 프론트 도메인, 예: `https://www.herpfree.co.kr` |

OAuth 콘솔과 환경변수는 Dev/Prod를 분리한다. 상세 기준은 [`oauth-setup.md`](./oauth-setup.md)를 따른다.

배포 후 Amplify URL을 EC2 `.env.prod`의 `CORS_ALLOWED_ORIGINS`에 추가하고 API 재기동:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

커스텀 도메인(`www.도메인`)은 Amplify → Domain management + Route 53.

---

## 5. RDS 전환 (B안, 선택)

### 현재 staging 구성 (2026-08-14)

| 항목 | 값 |
| --- | --- |
| DB identifier | `herfree-staging-mysql` |
| 엔진/크기 | MySQL 8.4.10 / `db.t4g.micro` / Single-AZ |
| 저장소 | 암호화된 gp3 20GB, 최대 자동 확장 50GB |
| 네트워크 | Public access 비활성화, RDS SG 인바운드 0개 |
| 전송 보안 | `require_secure_transport=ON` |
| 비밀번호 | RDS 관리형 Secrets Manager secret, Git/문서에 원문 저장 금지 |
| 자동 백업 | 매일 02:00~02:30 KST, 1일 보존 (AWS Free plan 제한) |
| 운영 로그 | RDS error 로그만 CloudWatch로 전송, 30일 보존 |

staging EC2가 생기면 EC2 보안 그룹만 RDS의 3306 인바운드에 추가한다. 로컬 IP나 `0.0.0.0/0`은 추가하지 않는다. 앱은 master 계정을 직접 사용하지 않고 `herfree_db`에만 권한이 있는 별도 계정을 사용한다.

production은 staging과 별도 RDS로 만든다. 운영 공개 전 Paid plan에서 자동 백업을 7일 이상으로 설정하고, 최신 백업을 임시 DB로 복원하는 연습을 통과해야 한다.

Flyway migration이나 대량 데이터 변경 직전에는 자동 백업과 별도로 수동 스냅샷을 만든다.

```powershell
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
aws rds create-db-snapshot `
  --profile herfree-staging `
  --region ap-northeast-2 `
  --db-instance-identifier herfree-staging-mysql `
  --db-snapshot-identifier "herfree-staging-before-deploy-$stamp"
```

수동 스냅샷은 자동 삭제되지 않으므로 검증이 끝난 오래된 staging 스냅샷은 월 1회 정리한다. production 스냅샷 삭제 주기는 개인정보 보존·파기 정책과 함께 확정한다.

1. RDS MySQL 8.4 생성 (`utf8mb4_unicode_ci`)
2. 보안 그룹: **EC2 SG → RDS 3306** 만 허용
3. `.env.prod`에 JDBC URL 추가:

```env
SPRING_DATASOURCE_URL=jdbc:mysql://herfree.xxxxx.ap-northeast-2.rds.amazonaws.com:3306/herfree_db?serverTimezone=UTC&characterEncoding=UTF-8
SPRING_DATASOURCE_USERNAME=herfree_user
SPRING_DATASOURCE_PASSWORD=...
```

4. API만 기동:

```bash
docker compose -f docker-compose.aws-api.yml --env-file .env.prod up -d --build
```

5. Flyway migration은 API 기동 시 자동 적용. **배포 전 mysqldump 백업 필수.**

---

## 6. 운영자 계정

운영에서 `ADMIN_BOOTSTRAP_ENABLED=false` (**필수**).

최초 SUPER_ADMIN: [admin-setup.md](./admin-setup.md) — SQL 시드 또는 1회 bootstrap 후 즉시 `false`.

```bash
# EC2에서 MySQL 컨테이너 접속 예시 (A안)
docker exec -it herfree-mysql-prod mysql -uherfree_user -p herfree_db
# infra/scripts/promote-admin.sql 참고
```

---

## 7. 배포 후 스모크 (5분)

[ops-security-checklist.md](./ops-security-checklist.md) §3 + [deployment.md](./deployment.md) §9 Go/No-Go.

| # | 테스트 | 기대 |
|---|--------|------|
| 1 | Amplify `/` | 200, 비로그인 홈 |
| 2 | Amplify `/login` → 로그인 | 200 + 토큰 |
| 3 | `/api/users/me` (Amplify 경유) | 200 |
| 4 | 커뮤니티 이미지 글 작성 | S3 URL 저장 |
| 5 | `/admin` SUPER_ADMIN | 접속 |
| 6 | `GET https://api.../actuator/health` | 200 |

---

## 8. CI/CD (선택)

현재: `.github/workflows/ci.yml` — test + build만.

| 구성요소 | 1차 | 확장 |
|----------|-----|------|
| Frontend | Amplify Git 연동 (push → auto deploy) | — |
| Backend | EC2 SSH + `deploy-vps.sh` | GitHub Actions → SSM Run Command |
| DB backup | `infra/scripts/backup-db.sh` cron | S3 업로드 추가 |

---

## 9. 비용 가이드 (서울 리전, 대략)

| A안 (런칭) | 월 |
|------------|-----|
| EC2 t3.small | ~2.5만 원 |
| Elastic IP (연결 시) | ~0.5만 원 |
| Amplify (빌드+호스팅 소량) | ~0~1만 원 |
| S3 + 전송 소량 | ~0.5만 원 |
| Route 53 hosted zone | ~0.7만 원 |
| **합계** | **~3~5만 원** |

| B안 (+ RDS) | 월 |
|-------------|-----|
| 위 + db.t4g.micro RDS | +~2~3만 원 |

---

## 10. Vercel 대신 Amplify를 쓰는 이유 (AWS 통합)

- 같은 AWS 계정·빌링·IAM 체계
- Next.js SSR/App Router 공식 지원
- `API_REWRITE_TARGET` 패턴은 Vercel과 **동일** (`frontend/src/app/api/[...path]/route.ts`)
- 기존 `docker-compose.prod.yml`·Nginx·S3 설정 **재사용**

---

## 11. 관련 파일

| 파일 | 용도 |
|------|------|
| `docker-compose.prod.yml` | EC2 — API + MySQL (A안) |
| `docker-compose.aws-api.yml` | EC2 — API only + RDS (B안) |
| `.env.prod.example` | 운영 env 템플릿 |
| `infra/scripts/ec2-bootstrap.sh` | EC2 Docker·Nginx 초기 설치 |
| `infra/scripts/deploy-vps.sh` | API 컨테이너 빌드·기동 |
| `infra/nginx/herfree.conf` | API 역프록시 |
| `infra/aws/README.md` | S3·IAM |

---

## 12. 변경 이력

| 날짜 | 내용 |
|------|------|
| 2026-07-10 | §3.7 SMTP 체크리스트, 탈퇴 시 일지 삭제·S3 IAM Role 업로드 정책 반영 |
| 2026-07-10 | §3.6 타임존 정책 추가 (EC2 KST, API·DB UTC), 체크리스트 #8 |
| 2026-07-09 | AWS 배포 가이드 초안 (Amplify + EC2 + S3, RDS 선택) |
# CANONICAL AWS DEPLOYMENT

> 운영 토폴로지와 공개 전 증적의 단일 기준은
> [production-architecture.md](./production-architecture.md)다.
> 기존 리소스에는 먼저 import와 plan-only drift audit을 수행하며 검토 없이 apply하지 않는다.
