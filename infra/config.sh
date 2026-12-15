# Shared defaults for deploy.sh / verify.sh / destroy.sh.
# Every value can be overridden via environment variable, e.g.
#   PARTICIPANTS=0 ./deploy.sh        # trainer VM only (vm-aicoding-00)
RESOURCE_GROUP="${RESOURCE_GROUP:-rg-ai-coding-workshop}"
LOCATION="${LOCATION:-swedencentral}"
PARTICIPANTS="${PARTICIPANTS:-18}"          # +1 VM for the trainer (vm-aicoding-00)
# 2 vCPUs / 16 GB. Intel (nested virtualization) is required for Docker Sandboxes (sbx), and every
# sandbox is a microVM that takes 50% of the host RAM by default, hence E2s instead of D2s (8 GB).
VM_SIZE="${VM_SIZE:-Standard_E2s_v5}"
NAME_PREFIX="${NAME_PREFIX:-aicoding}"
ADMIN_USER="${ADMIN_USER:-dev}"
STACK_NAME="${STACK_NAME:-stack-ai-coding-workshop}"   # further batches: <name>-07, <name>-14, ...
BATCH_SIZE="${BATCH_SIZE:-7}"                # VMs per deployment; do not change while VMs exist
