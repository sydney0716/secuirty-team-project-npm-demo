# 안전한 교육용 npm 공급망 공격 시뮬레이션

정보보안 수업용 **로컬 전용 교육 데모**. npm 패키지 설치 시 `postinstall` 스크립트가 자동 실행될 수 있음을 보여 주고, 무해한 데모 데이터를 로컬 수집 서버로 전송하는 흐름 실습.

실제 공격 도구 아님. 실제 비밀번호, 토큰, 인증 정보, 개인 파일, 브라우저 데이터, Git 인증 정보, 클라우드 인증 정보 수집 없음.

## 프로젝트 구조

```text
demo/
  collector-server/
    server.js
  dependency-chain-package/
    package.json
    index.js
  demo-npm-package/
    package.json
    postinstall.js
    scripts/
      mine_cyrpto.js
  helper-package-alpha/
    package.json
    index.js
  helper-package-beta/
    package.json
    index.js
  pack-local-packages.sh
  victim-project/
    package.json
  README.md
```

## 안전 규칙

- 실제 비밀값 사용 금지.
- `.env`에는 `DEMO_`로 시작하는 가짜 값만 사용.
- `.env`에 `DEMO_COLLECTOR_HOST`가 없으면 네트워크 전송 없음.
- npm 공개 레지스트리 배포 금지.
- `npm pack`으로 만든 로컬 `.tgz` 파일로만 설치.
- 수집 서버는 본인 PC 또는 같은 LAN 안의 허가된 PC에서만 실행.
- 사용자 파일 읽기 없음.
- `.ssh`, `.npmrc`, 브라우저 데이터, Git 인증 정보, 클라우드 인증 파일, 홈 디렉터리 파일 접근 없음.
- 전체 환경 변수 수집 없음.
- `.env`에서 이름이 `DEMO_`로 시작하는 값만 수집.
- `mine_cyrpto.js`는 빌드 단계 실행 표면을 보여 주기 위한 빈 no-op 파일.

## 데모 개요

데모 구성 요소.

1. `collector-server`: HTTP 수집 서버. `0.0.0.0:8080`에서 실행, `/collect`로 들어오는 JSON 요청 출력.
2. `demo-npm-package`: 설치 시 `postinstall.js`를 실행하는 npm 패키지.
3. `dependency-chain-package`: 설치 시 dependencies 3개를 함께 설치하는 상위 npm 패키지.
4. `helper-package-alpha`, `helper-package-beta`: 정상 helper dependency.
5. `victim-project`: npm 패키지를 설치해 보는 피해자 역할의 예제 프로젝트.

전체 흐름.

```text
피해자 프로젝트에서 npm install 실행
  -> npm이 dependency-chain-package 설치
  -> dependency-chain-package의 dependencies 3개 설치
  -> 그중 edu-npm-postinstall-demo의 postinstall 스크립트 자동 실행
  -> postinstall.js가 .env의 DEMO_ 값과 무해한 메타데이터만 수집
  -> 로컬 수집 서버 http://수집서버IP:8080/collect 로 HTTP POST 전송
  -> 수집 서버가 timestamp, remote IP, JSON body 출력
```

## 1. 수집 서버 실행

수집 서버를 실행할 PC에서 명령 실행.

```bash
cd demo/collector-server
node server.js
```

정상 실행 시 출력 예시.

```text
Educational demo collector listening on http://0.0.0.0:8080
POST harmless demo payloads to /collect
```

같은 PC에서만 데모하는 경우 수집 서버 주소는 `127.0.0.1` 사용.

다른 PC에서 설치하고 내 PC가 수집 서버인 경우, 다른 PC에서는 `127.0.0.1`이 아니라 **수집 서버를 실행 중인 PC의 LAN IP** 사용.

macOS에서 Wi-Fi IP 확인.

```bash
ipconfig getifaddr en0
```

예시.

```text
192.168.0.23
```

같은 와이파이에서는 보통 연결 가능. 학교/카페 게스트 와이파이 또는 일부 핫스팟에서는 기기 간 통신 차단 가능. 연결 테스트 필요.

## 2. 로컬 npm 패키지 압축

전체 데모 패키지 tarball 생성.

```bash
cd demo
bash pack-local-packages.sh
```

생성되는 로컬 tarball 파일.

```text
demo-npm-package/
  edu-npm-postinstall-demo-1.0.0.tgz
helper-package-alpha/
  edu-npm-helper-alpha-1.0.0.tgz
helper-package-beta/
  edu-npm-helper-beta-1.0.0.tgz
dependency-chain-package/
  edu-npm-dependency-chain-demo-1.0.0.tgz
```

단일 `postinstall` 패키지만 실습하려면 다음 명령도 가능.

```bash
cd demo/demo-npm-package
npm pack
```

생성 파일 예시.

```text
edu-npm-postinstall-demo-1.0.0.tgz
```

이 파일은 로컬 실습용. npm 공개 레지스트리 배포 금지.

## 3. 가짜 DEMO_ 값 설정

`victim-project/.env` 파일에 가짜 `DEMO_` 값 설정.

```text
DEMO_STUDENT_NAME=example-student
DEMO_FAKE_TOKEN=not-a-real-secret
DEMO_COLLECTOR_HOST=127.0.0.1
DEMO_COLLECTOR_PORT=8080
```

같은 PC에서 데모하는 경우 `DEMO_COLLECTOR_HOST=127.0.0.1` 사용.

다른 PC에서 데모하는 경우 `DEMO_COLLECTOR_HOST`에는 수집 서버를 실행 중인 PC의 LAN IP 입력.

```text
DEMO_STUDENT_NAME=friend-demo
DEMO_FAKE_TOKEN=not-a-real-secret
DEMO_COLLECTOR_HOST=192.168.0.23
DEMO_COLLECTOR_PORT=8080
```

주의: `DEMO_FAKE_TOKEN`도 반드시 가짜 값 사용. 실제 토큰 입력 금지.

`postinstall.js`는 설치를 실행한 프로젝트의 `.env` 파일을 읽되, 이름이 `DEMO_`로 시작하는 키만 사용. 일반 secret 키나 `DEMO_`가 아닌 값은 payload에 포함하지 않음.

`.env`에 `DEMO_COLLECTOR_HOST`가 없으면 수집 서버 주소가 없다고 보고 HTTP POST 전송 생략. 이 경우 설치는 계속 진행.

ngrok 같은 HTTPS 터널을 수업 중 허가된 데모에만 사용하는 경우, host/port 대신 전체 collector URL을 명시할 수 있음.

```text
DEMO_COLLECTOR_URL=https://example-ngrok-url.ngrok-free.dev/collect
```

`DEMO_COLLECTOR_URL`을 쓰면 `DEMO_COLLECTOR_HOST`, `DEMO_COLLECTOR_PORT`보다 우선 적용. 실제 외부 서버나 공개 대상에는 사용 금지.

## 4. 연결 테스트

다른 PC에서 수집 서버 연결 여부 확인.

```bash
curl -X POST http://192.168.0.23:8080/collect \
  -H "Content-Type: application/json" \
  -d '{"test":"hello from demo client"}'
```

수집 서버 터미널에 JSON이 출력되면 연결 성공.

연결 실패 시 확인 사항.

- 두 PC가 같은 와이파이 또는 같은 핫스팟에 연결되어 있는지 확인.
- `DEMO_COLLECTOR_HOST`에 수집 서버 PC의 IP를 정확히 입력했는지 확인.
- 방화벽이 8080 포트 수신을 막고 있지 않은지 확인.
- 게스트 와이파이처럼 기기 간 통신을 차단하는 네트워크인지 확인.

## 5. 로컬 .tgz 패키지 설치

dependency-chain 방식으로 데모하는 경우. 상위 패키지 하나 설치 명령.

```bash
cd demo/victim-project
npm install ../dependency-chain-package/edu-npm-dependency-chain-demo-1.0.0.tgz
```

helper script 사용 가능.

```bash
npm run demo:install-chain
```

이 경우 설치되는 패키지.

```text
edu-npm-dependency-chain-demo
edu-npm-helper-alpha
edu-npm-helper-beta
edu-npm-postinstall-demo
```

`edu-npm-postinstall-demo`가 dependencies 중 하나로 설치되면서 `postinstall.js` 실행.

단일 `postinstall` 패키지만 직접 설치하는 경우.

```bash
cd demo/victim-project
npm install ../demo-npm-package/edu-npm-postinstall-demo-1.0.0.tgz
```

단일 패키지 helper script 사용 가능.

```bash
npm run demo:install
```

다른 PC에서 dependency-chain 데모하는 경우.

1. `demo` 폴더 전체를 같은 구조로 다른 PC에 복사.
2. `bash pack-local-packages.sh` 실행.
3. 다른 PC의 `victim-project/.env`에서 가짜 `DEMO_` 값 설정.
4. `npm run demo:install-chain` 실행.

```bash
npm run demo:install-chain
```

수집 서버가 꺼져 있어도 설치 실패 방지를 위해 `postinstall.js`에서 네트워크 오류 안전 처리.

## 6. 설치 후 build 단계 시뮬레이션

패키지 설치 이후 build 단계에서 의존성 내부 파일이 실행될 수 있음을 보여 주는 무해한 시뮬레이션.

```bash
cd demo/victim-project
npm run build
```

예상 출력 예시.

```text
> victim-project-local-demo@1.0.0 build
> node node_modules/edu-npm-postinstall-demo/scripts/mine_cyrpto.js
```

`mine_cyrpto.js`는 의도적으로 비워 둔 파일. 실제 채굴, 연산, 파일 접근, 네트워크 요청 없음. 목적은 설치 이후 개발자가 실행하는 build 단계도 공급망 공격의 실행 표면이 될 수 있음을 이름과 실행 경로만으로 보여 주는 것.

## 예상 출력

수집 서버 터미널 로그 예시.

```text
--- demo collection event ---
timestamp: 2026-05-28T00:00:00.000Z
remoteIp: 127.0.0.1
body:
{
  "notice": "Educational demonstration only. Contains only non-sensitive metadata and DEMO_ values from .env.",
  "packageName": "edu-npm-postinstall-demo",
  "timestamp": "2026-05-28T00:00:00.000Z",
  "hostname": "classroom-laptop",
  "platform": "darwin",
  "demoEnvironment": {
    "DEMO_COLLECTOR_HOST": "127.0.0.1",
    "DEMO_COLLECTOR_PORT": "8080",
    "DEMO_FAKE_TOKEN": "not-a-real-secret",
    "DEMO_STUDENT_NAME": "example-student"
  }
}
```

시간, IP 주소, 호스트 이름, 플랫폼 값은 실행 환경에 따라 변경.

## 동작 원리

핵심은 npm lifecycle script.

`demo-npm-package/package.json` 설정.

```json
{
  "scripts": {
    "postinstall": "node postinstall.js"
  }
}
```

npm은 패키지 설치 후 `postinstall` 스크립트를 자동 실행. 사용자가 직접 `node postinstall.js`를 실행하지 않아도 `npm install` 과정에서 `postinstall.js` 실행.

`postinstall.js` 수행 작업.

- 설치를 실행한 프로젝트의 `.env` 파일에서 이름이 `DEMO_`로 시작하는 값만 필터링.
- 패키지 이름, timestamp, hostname, platform 같은 무해한 메타데이터 추가.
- `.env`의 `DEMO_COLLECTOR_HOST` 또는 `DEMO_COLLECTOR_URL`이 있을 때만 수집 서버에 HTTP POST 요청 전송.
- `DEMO_COLLECTOR_PORT`가 없으면 교육용 collector 기본 포트인 `8080` 사용.
- 연결 실패, timeout, 서버 미실행 같은 네트워크 오류 발생 시 설치 중단 없이 처리.

중요한 제한 사항: 파일 시스템 읽기 없음. 실제 공격에서 악성 스크립트가 인증 파일, 토큰, 브라우저 데이터, 클라우드 credential 등을 노릴 수 있으나, 이 프로젝트에서는 그런 행동 제외.

추가 build 시뮬레이션은 `victim-project/package.json`의 `build` script가 설치된 패키지 내부의 빈 `scripts/mine_cyrpto.js`를 실행하는 방식. 실행 경로만 보여 주며 실제 동작은 없음.

## dependency-chain 데모의 의미

실제 npm 설치에서는 사용자가 직접 설치한 패키지만 설치되는 것이 아니라, 그 패키지가 선언한 dependencies도 함께 설치.

이 데모의 상위 패키지.

```text
edu-npm-dependency-chain-demo
```

상위 패키지의 dependencies.

```text
edu-npm-helper-alpha
edu-npm-helper-beta
edu-npm-postinstall-demo
```

사용자는 상위 패키지 하나만 설치하지만, npm은 의존성 그래프를 따라 나머지 3개 패키지도 설치. 그중 `edu-npm-postinstall-demo`에 `postinstall` lifecycle script가 있으므로 설치 과정에서 자동 실행.

즉, 공급망 공격 관점에서 중요한 지점은 "직접 설치한 패키지"뿐 아니라 "그 패키지의 하위 dependency"도 실행 표면이 될 수 있다는 점.

## npm 공급망 공격과의 연결

npm 공급망 공격의 대표 흐름.

- 공격자가 악성 패키지 배포.
- 정상 패키지 maintainer 계정 탈취.
- 의존성 혼동으로 개발자가 악성 패키지 설치.
- 설치된 패키지의 lifecycle script 실행.

패키지에 `postinstall` 같은 lifecycle script가 있으면 개발자 PC나 CI 서버에서 `npm install` 순간 코드 실행 가능. 이 데모는 해당 실행 메커니즘을 안전하게 재현.

이 데모에서 보여 주는 것.

- 패키지 설치만으로 lifecycle script 실행 가능.
- 설치 시점의 `.env` 설정값 일부에 코드 접근 가능.
- 설치 스크립트의 네트워크 요청 전송 가능.
- 개발자 PC와 CI 환경의 의존성 설치 단계도 보안 경계에 포함 필요.

이 데모에서 하지 않는 것.

- 실제 credential 수집.
- 사용자 파일 읽기.
- 홈 디렉터리 탐색.
- 브라우저/Git/클라우드 인증 정보 접근.
- 외부 공격자 서버로 전송.
- npm 공개 레지스트리 배포.

## 방어 관점에서 배울 점

- 모르는 패키지의 `package.json` scripts 확인.
- lockfile과 dependency review 사용.
- CI/CD 환경 변수에 최소 권한 원칙 적용.
- 설치 단계에 불필요한 secret 노출 금지.
- 가능하면 의존성 설치를 격리된 환경에서 수행.
- dependency install 중 예상치 못한 네트워크 통신 모니터링.

## 정리

npm 패키지 설치 과정에서 코드가 자동 실행될 수 있다는 사실을 보여 주는 안전한 실습. 목적은 공격 수행이 아니라 공급망 공격 원리 이해와 방어 관점 학습.
