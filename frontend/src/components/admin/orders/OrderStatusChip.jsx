
import { Chip } from "@mui/material";

const STATUS_CONFIG = {
  pending_confirmation: {
    label: "Pending Confirmation",
    color: "warning",
  },
  paid: {
    label: "Paid",
    color: "success",
  },
  rejected: {
    label: "Rejected",
    color: "error",
  },
  cancelled: {
    label: "Cancelled",
    color: "default",
  },
  refunded: {
    label: "Refunded",
    color: "info",
  },
};

export default function OrderStatusChip({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: status || "Unknown",
    color: "default",
  };

  return (
    <Chip
      size="small"
      label={config.label}
      color={config.color}
      variant="outlined"
    />
  );
}
