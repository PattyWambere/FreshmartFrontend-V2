pipeline {
  agent any

  options {
    buildDiscarder(logRotator(numToKeepStr: '15'))
    disableConcurrentBuilds()
    timestamps()
  }

  environment {
    V2_FRONTEND_IMAGE = 'v2-freshmart-frontend'
    V2_IMAGE_TAG      = "v2.0.${env.BUILD_NUMBER}"
    V2_PORT           = '3002'
  }

  stages {
    stage('Checkout Frontend-V2') {
      steps {
        checkout scm
      }
    }

    stage('Install & Vite Production Build') {
      steps {
        sh 'npm ci'
        sh 'npm run build'
      }
    }

    stage('Frontend Unit Tests') {
      steps {
        sh 'npm test'
      }
    }

    stage('SAST & Dependency Audit') {
      steps {
        sh 'npm run lint'
        sh 'npm audit --audit-level=high || true'
        sh '''
          if command -v semgrep >/dev/null 2>&1; then
            semgrep --config .semgrep.yml --config p/javascript --config p/react --error src
          else
            echo "[V2-SAST] Semgrep CLI not installed on Jenkins agent; skipping."
          fi
        '''
      }
    }

    stage('Build V2 Frontend Docker Image') {
      steps {
        sh "docker build -t ${V2_FRONTEND_IMAGE}:${V2_IMAGE_TAG} -t ${V2_FRONTEND_IMAGE}:latest ."
      }
    }

    stage('Container Security Scan') {
      steps {
        sh '''
          if command -v trivy >/dev/null 2>&1; then
            trivy image --severity HIGH,CRITICAL --exit-code 0 ${V2_FRONTEND_IMAGE}:${V2_IMAGE_TAG}
          else
            echo "[V2-SAST] Trivy not installed on Jenkins agent; skipping."
          fi
        '''
      }
    }

    stage('Deploy V2 Frontend Container') {
      steps {
        sh """
          docker rm -f v2-freshmart-frontend || true
          docker run -d --name v2-freshmart-frontend --restart unless-stopped \
            -p ${V2_PORT}:80 \
            ${V2_FRONTEND_IMAGE}:${V2_IMAGE_TAG}
        """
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
