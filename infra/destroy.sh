#!/usr/bin/env bash
# Deletes all workshop resources (the deployment stack and everything it manages).
# The resource group itself is kept (empty). Only touches $RESOURCE_GROUP.
#
#   ./destroy.sh        # asks for confirmation
#   ./destroy.sh -y     # no confirmation
set -euo pipefail
cd "$(dirname "$0")"
source ./config.sh

ASSUME_YES=false
[[ "${1:-}" == "-y" ]] && ASSUME_YES=true

echo "Resources in $RESOURCE_GROUP:"
az resource list -g "$RESOURCE_GROUP" --query "[].{name:name, type:type}" -o table
if ! $ASSUME_YES; then
  read -r -p "Delete ALL of them (resource group is kept)? [y/N] " a; [[ "$a" =~ ^[yY]$ ]] || exit 1
fi

# VMs that failed OS provisioning are not managed by the stack and would block the
# deletion of NICs/PIPs/VNet, so remove them first.
FAILED_VMS=$(az vm list -g "$RESOURCE_GROUP" --query "[?provisioningState=='Failed'].id" -o tsv)
if [[ -n "$FAILED_VMS" ]]; then
  echo "Deleting VMs in failed state first..."
  az vm delete --ids $FAILED_VMS --yes -o none || true
fi

# One stack per batch (see deploy.sh). The first one owns the network, so it is deleted last.
STACKS=$(az stack group list -g "$RESOURCE_GROUP" --query "[?starts_with(name, '$STACK_NAME')].name" -o tsv | sort -r)
delete_stack() { az stack group delete -g "$RESOURCE_GROUP" -n "$1" --action-on-unmanage deleteAll --yes -o none; }
for s in $STACKS; do
  echo "Deleting stack $s and all its resources (takes a few minutes)..."
  delete_stack "$s" || echo "Stack deletion reported errors, cleaning up leftovers..."
done

# Safety net: anything left over in the RG (e.g. created manually during the workshop).
# VMs first, then the rest, retried because of dependencies (NIC -> PIP/NSG -> VNet).
for attempt in 1 2 3 4 5; do
  IDS=$(az resource list -g "$RESOURCE_GROUP" --query "[].id" -o tsv)
  [[ -z "$IDS" ]] && break
  echo "Leftover resources (attempt $attempt), deleting..."
  VM_IDS=$(grep -i '/virtualMachines/' <<<"$IDS" || true)
  [[ -n "$VM_IDS" ]] && az vm delete --ids $VM_IDS --yes -o none || true
  IDS=$(az resource list -g "$RESOURCE_GROUP" --query "[].id" -o tsv)
  [[ -n "$IDS" ]] && az resource delete --ids $IDS -o none 2>/dev/null || true
done

# Remove (possibly failed) stack objects once their resources are gone.
for s in $(az stack group list -g "$RESOURCE_GROUP" --query "[?starts_with(name, '$STACK_NAME')].name" -o tsv | sort -r); do
  delete_stack "$s" || true
done

LEFT=$(az resource list -g "$RESOURCE_GROUP" --query "length(@)" -o tsv)
if [[ "$LEFT" == "0" ]]; then
  echo "Done. $RESOURCE_GROUP is empty."
else
  echo "WARNING: $LEFT resource(s) still in $RESOURCE_GROUP:"
  az resource list -g "$RESOURCE_GROUP" --query "[].{name:name, type:type}" -o table
  exit 1
fi
