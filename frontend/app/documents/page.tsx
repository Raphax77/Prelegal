import { AuthGate } from "@/components/auth-gate";
import { DocumentHistory } from "@/components/document-history";

export default function DocumentsPage() {
  return (
    <AuthGate>
      <DocumentHistory />
    </AuthGate>
  );
}
