// Build -> import into k3s -> helm upgrade (Neon import + migrations run as backend init containers) -> helm test.
// Runs on the k3s box itself. Needs on the agent: docker, `sudo -n k3s` (or root), curl.
// helm/kubectl are downloaded into the workspace on first run.
// Jenkins credentials (Secret text): fms-neon-url, fms-encryption-key; optional: fms-gemini-key, fms-openai-key, fms-google-client-secret.
// Jenkins credential (SSH private key): kit-deploy-key (read-only access to the private shared kit used to build the frontend image).
// Re-running is safe: the import is skipped once the in-cluster DB exists.

def HELM_VERSION = 'v3.16.3'
def KUBECTL_VERSION = 'v1.31.3'

// Secret-text credential -> file (for helm --set-file, so values never hit argv or logs); optional ones are skipped when absent.
def secretFile(String id, String path, boolean required) {
    try {
        withCredentials([string(credentialsId: id, variable: 'V')]) {
            writeFile file: path, text: V
        }
    } catch (e) {
        if (required) { error "Missing Jenkins credential '${id}'" }
        echo "optional credential '${id}' not set - keeping the existing value"
    }
}

pipeline {
    agent { label 'built-in' } // the k3s box itself; other nodes (e.g. laptop) have no k3s/sudo
    options {
        disableConcurrentBuilds()
        timeout(time: 60, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '20'))
        timestamps()
    }
    triggers { pollSCM('H/5 * * * *') }
    environment {
        NAMESPACE = 'fms'
        RELEASE = 'fms'
        CHART = 'deploy/helm/fms'
        PATH = "${WORKSPACE}/.bin:${PATH}"
        DOCKER_BUILDKIT = '1'
        KUBECONFIG = "${WORKSPACE}/.kubeconfig"
        PUBLIC_DOMAIN = 'vitta.sadhaklab.in' // Cloudflare tunnel hostname
        GOOGLE_CLIENT_ID = '159337187376-09bergo0q7cjvlg0jsvbc0q9bc6utiiq.apps.googleusercontent.com' // public, not a secret
        DEPLOY = "${(env.BRANCH_NAME ?: env.GIT_BRANCH ?: '') ==~ /(origin\/)?main/}"
    }
    stages {
        stage('Tooling') {
            steps {
                sh """
                    set -eu
                    mkdir -p .bin
                    [ -x .bin/helm-${HELM_VERSION} ] || {
                        curl -fsSL https://get.helm.sh/helm-${HELM_VERSION}-linux-amd64.tar.gz | tar -xz -C .bin --strip-components=1 linux-amd64/helm
                        mv .bin/helm .bin/helm-${HELM_VERSION}
                    }
                    ln -sf helm-${HELM_VERSION} .bin/helm
                    [ -x .bin/kubectl-${KUBECTL_VERSION} ] || {
                        curl -fsSL -o .bin/kubectl-${KUBECTL_VERSION} https://dl.k8s.io/release/${KUBECTL_VERSION}/bin/linux/amd64/kubectl
                        chmod +x .bin/kubectl-${KUBECTL_VERSION}
                    }
                    ln -sf kubectl-${KUBECTL_VERSION} .bin/kubectl

                    # kubeconfig: k3s's own, read via sudo when the jenkins user can't read it directly
                    src=/etc/rancher/k3s/k3s.yaml
                    { cat \$src 2>/dev/null || sudo -n cat \$src; } > .kubeconfig
                    chmod 600 .kubeconfig
                    kubectl get nodes
                """
            }
        }
        stage('Validate chart') {
            steps {
                sh """
                    helm lint ${CHART} --set domain=ci.local --set secrets.encryptionKey=k
                    helm template ${RELEASE} ${CHART} --set domain=ci.local --set secrets.encryptionKey=k >/dev/null
                """
            }
        }
        stage('Build images') {
            when { expression { env.DEPLOY == 'true' } }
            steps {
                script { env.TAG = sh(returnStdout: true, script: 'git rev-parse --short=8 HEAD').trim() }
                // root context: backend/tsconfig.json maps @shared/* to ../shared
                // retry: finished layers are cached, so a network blip only repeats the failed step
                retry(3) {
                    sh """
                        docker build -t fms-backend:${TAG} -f backend/Dockerfile.k3s .
                    """
                    // Private shared kit: frontend build mounts the deploy key as the BuildKit secret kit_deploy_key.
                    withCredentials([sshUserPrivateKey(credentialsId: 'kit-deploy-key', keyFileVariable: 'KIT_DEPLOY_KEY_FILE')]) {
                        sh '''
                            docker build --secret id=kit_deploy_key,src="$KIT_DEPLOY_KEY_FILE" -t fms-frontend:$TAG -f frontend/Dockerfile.prod .
                        '''
                    }
                }
            }
        }
        stage('Load into k3s') {
            when { expression { env.DEPLOY == 'true' } }
            steps {
                // no registry: straight into containerd, so the pod's image pull is a cache hit.
                // pinned: under disk pressure the kubelet GCs unused images, and a fresh import is unused until its pod starts,
                // so it was deleted and the pull fell through to docker.io (build #19). post/success unpins older builds.
                sh """
                    set -eu
                    for img in fms-backend:${TAG} fms-frontend:${TAG}; do
                        docker save \$img | { sudo -n k3s ctr images import - || k3s ctr images import -; }
                        ref=docker.io/library/\$img
                        { sudo -n k3s ctr images label \$ref io.cri-containerd.pinned=pinned || k3s ctr images label \$ref io.cri-containerd.pinned=pinned; } >/dev/null
                    done
                """
            }
        }
        stage('Deploy') {
            when { expression { env.DEPLOY == 'true' } }
            steps {
                script {
                    sh 'mkdir -p .secrets && chmod 700 .secrets'
                    secretFile('fms-neon-url', '.secrets/neon', true)
                    secretFile('fms-encryption-key', '.secrets/enc', true)
                    secretFile('fms-gemini-key', '.secrets/gemini', false)
                    secretFile('fms-openai-key', '.secrets/openai', false)
                    secretFile('fms-google-client-secret', '.secrets/google', false)
                }
                // no --wait: helm waits for every PVC to bind, but postgres-backups (WaitForFirstConsumer) only binds when the first backup runs, so it always timed out; rollout status below waits on what matters
                // no --atomic: a failed first install would uninstall and regenerate the DB password while the Postgres PVC (and its old password) survives; the long timeout covers the one-time import
                sh '''
                    set -eu
                    domain="fms.$(hostname).local"
                    set --
                    [ -f .secrets/gemini ] && set -- "$@" --set-file secrets.geminiApiKey=.secrets/gemini
                    [ -f .secrets/openai ] && set -- "$@" --set-file secrets.openaiApiKey=.secrets/openai
                    [ -f .secrets/google ] && set -- "$@" --set-file secrets.googleClientSecret=.secrets/google
                    helm upgrade --install "$RELEASE" "$CHART" -n "$NAMESPACE" --create-namespace \
                        --timeout 30m \
                        --set domain="$domain" --set images.tag="$TAG" \
                        --set publicDomain="$PUBLIC_DOMAIN" --set google.clientId="$GOOGLE_CLIENT_ID" \
                        --set-file secrets.neonUrl=.secrets/neon \
                        --set-file secrets.encryptionKey=.secrets/enc "$@"
                    kubectl -n "$NAMESPACE" rollout status sts/postgres deploy/redis deploy/backend deploy/frontend --timeout 30m
                    echo "Deployed: https://$domain and https://$PUBLIC_DOMAIN"
                '''
            }
        }
        stage('Health check') {
            when { expression { env.DEPLOY == 'true' } }
            steps {
                sh 'helm test "$RELEASE" -n "$NAMESPACE" --logs --timeout 3m'
            }
        }
    }
    post {
        success {
            // unpin older builds so the kubelet can GC them; the running one is in use, so GC skips it either way
            sh '''
                c="k3s ctr"; sudo -n true 2>/dev/null && c="sudo -n k3s ctr"
                $c images ls -q | grep -E '^docker.io/library/fms-(backend|frontend):' | grep -v ":$TAG\$" |
                    while read -r ref; do $c images label "$ref" io.cri-containerd.pinned= >/dev/null || true; done
            '''
        }
        failure {
            sh '''
                kubectl get pods -n "$NAMESPACE" -o wide || true
                for c in import-neon migrate backend; do kubectl logs -n "$NAMESPACE" deploy/backend -c $c --tail=80 || true; done
                kubectl get events -n "$NAMESPACE" --sort-by=.lastTimestamp | tail -20 || true
            '''
        }
        cleanup {
            // runs after failure diagnostics; keeps only the 3 newest builds of each image; secrets never outlive the build
            sh '''
                rm -rf .secrets .kubeconfig
                for r in fms-backend fms-frontend; do
                    docker images "$r" --format '{{.Tag}}' | tail -n +4 | xargs -r -I{} docker rmi "$r:{}" || true
                done
            '''
        }
    }
}
