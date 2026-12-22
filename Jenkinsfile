pipeline {
    agent {
        docker {
            image 'node:22'
        }
    }

    stages {
        stage('install') {
            steps {
                sh 'node -v'
                sh 'npm -v'
                script {
                    String tag = sh(returnStdout: true, script: 'git tag --contains').trim()
                    String branchName = sh(returnStdout: true, script: 'git rev-parse --abbrev-ref HEAD').trim()
                    String commit = sh(returnStdout: true, script: 'git log -1 --oneline').trim()
                    String commitMsg = commit.substring(commit.indexOf(' ')).trim()

                    if (tag) {
                        currentBuild.displayName = "#${BUILD_NUMBER}, tag ${tag}"
                    } else {
                        currentBuild.displayName = "#${BUILD_NUMBER}, branch ${branchName}"
                    }

                    String author = sh(returnStdout: true, script: "git log -1 --pretty=format:'%an'").trim()
                    currentBuild.description = "${author}<br />${commitMsg}"
                    echo 'starting installing'
                    sh 'npm ci'
                }
            }
        }

        stage('checks') {
            parallel {
                stage('tests') {
                    steps {
                        sh 'npm run coverage'
                        archiveArtifacts artifacts: 'coverage/**', onlyIfSuccessful: true
                        sh 'npm run test:api'
                    }
                }

                stage('eslint') {
                    steps {
                        sh 'npm run eslint'
                    }
                }

                stage('typecheck') {
                    steps {
                        sh 'npm run typecheck'
                    }
                }

                stage('build') {
                    steps {
                        sh 'VERSION="${VERSION:-${GIT_TAG:-main}}" npm run build:prod'
                        sh 'test -s dist/index.js'
                        sh 'VERSION="${VERSION:-${GIT_TAG:-main}}" npm run build:apps'
                        sh 'npm run pack:api'
                        archiveArtifacts artifacts: 'artifacts/aurahotels-api.tar.gz', fingerprint: true, onlyIfSuccessful: true
                        archiveArtifacts artifacts: 'dist/**', fingerprint: true, onlyIfSuccessful: true
                    }
                }
            }
        }

        stage('clean-all') {
            steps {
                sh 'rm -rf .[!.]*'
                sh 'rm -rf ./*'
                sh 'ls -a'
            }
        }
    }
}
