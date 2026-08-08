import { Badge } from "@/components/ui/badge";

type StatusChipProps = {
  children: React.ReactNode;
  tone?: "default" | "primary" | "success" | "warning";
};

export function StatusChip({ children, tone = "default" }: StatusChipProps) {
  return <Badge variant={tone}>{children}</Badge>;
}
