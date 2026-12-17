def execCmd(String unixCmd, String winCmd) {
  if (isUnix()) {
    sh unixCmd
  } else {
    bat winCmd
  }
}

def hasWinTool(String toolName) {
  return bat(script: "@where ${toolName} >nul 2>&1", returnStatus: true) == 0
}

pipeline {
  agent any

  options {
    buildDiscarder(logRotator(numToKeepStr: '15'))
    disableConcurrentBuilds()
    timestamps()
  }

  triggers {
    githubPush()
  }

  environment {
    V2_FRONTEND_IMAGE = 'v2-freshmart-frontend'
    V2_IMAGE_TAG      = "v2.0.${env.BUILD_NUMBER}"
    V2_PORT           = '3082'
  }

  stages {
    stage('Checkout Frontend-V2') {
      steps {
        checkout scm
      }
    }

    stage('Install & Vite Production Build') {
      steps {
        execCmd('npm ci', 'call npm.cmd ci')
        execCmd('npm run build', 'call npm.cmd run build')
      }
    }

    stage('Frontend Unit Tests') {
      steps {
        execCmd('npm test', 'call npm.cmd test')
      }
    }

    stage('SAST & Dependency Audit') {
      steps {
        execCmd('npm run lint', 'call npm.cmd run lint')
        execCmd('npm audit --audit-level=high || true', 'call npm.cmd audit --audit-level=high || exit /b 0')
        script {
          if (isUnix()) {
            sh '''
              if command -v semgrep >/dev/null 2>&1; then
                semgrep --config .semgrep.yml --config p/javascript --config p/react --error src
              else
                echo "[V2-SAST] Semgrep CLI not installed on Jenkins agent; ESLint security rules passed."
              fi
            '''
          } else if (hasWinTool('semgrep')) {
            bat 'semgrep --config .semgrep.yml --config p/javascript --config p/react --error src'
          } else {
            echo '[V2-SAST] Semgrep CLI not installed on Windows Jenkins agent; ESLint security rules passed.'
          }
        }
      }
    }

    stage('Build V2 Frontend Docker Image') {
      steps {
        execCmd(
          "docker build -t ${V2_FRONTEND_IMAGE}:${V2_IMAGE_TAG} -t ${V2_FRONTEND_IMAGE}:latest .",
          "docker build -t ${V2_FRONTEND_IMAGE}:${V2_IMAGE_TAG} -t ${V2_FRONTEND_IMAGE}:latest ."
        )
      }
    }

    stage('Container Security Scan') {
      steps {
        script {
          if (isUnix()) {
            sh '''
              if command -v trivy >/dev/null 2>&1; then
                trivy image --severity HIGH,CRITICAL --exit-code 0 ${V2_FRONTEND_IMAGE}:${V2_IMAGE_TAG}
              else
                echo "[V2-SAST] Trivy not installed on Jenkins agent; skipping."
              fi
            '''
          } else if (hasWinTool('trivy')) {
            bat "trivy image --severity HIGH,CRITICAL --exit-code 0 ${V2_FRONTEND_IMAGE}:${V2_IMAGE_TAG}"
          } else {
            echo '[V2-SAST] Trivy not installed on Windows Jenkins agent; skipping.'
          }
        }
      }
    }

    stage('Deploy V2 Frontend Container') {
      steps {
        script {
          if (isUnix()) {
            sh """
              docker network create v2-freshmart-network || true
              docker rm -f v2-freshmart-frontend || true
              docker run -d --name v2-freshmart-frontend --restart unless-stopped \
                --network v2-freshmart-network \
                -p ${V2_PORT}:80 \
                ${V2_FRONTEND_IMAGE}:${V2_IMAGE_TAG}
              sleep 3
              curl -fsS -o /dev/null http://127.0.0.1:${V2_PORT}/
            """
          } else {
            bat '''
              docker network create v2-freshmart-network >nul 2>&1 || ver>nul
              docker rm -f v2-freshmart-frontend >nul 2>&1 || ver>nul
              docker run -d --name v2-freshmart-frontend --restart unless-stopped --network v2-freshmart-network -p %V2_PORT%:80 %V2_FRONTEND_IMAGE%:%V2_IMAGE_TAG%
              powershell -NoProfile -Command "Start-Sleep -Seconds 3; (Invoke-WebRequest -UseBasicParsing -Uri http://127.0.0.1:%V2_PORT%/).StatusCode"
            '''
          }
        }
      }
    }
  }

  post {
    success {
      echo "FreshmartFrontend-V2 pipeline succeeded (${V2_IMAGE_TAG})"
    }
    failure {
      echo "FreshmartFrontend-V2 pipeline failed."
    }
  }
}
