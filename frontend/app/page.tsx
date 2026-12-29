import { AuthGate } from "@/components/auth-gate";
import { NdaBuilder } from "@/components/nda-builder";

export default function HomePage() {
  return (
    <AuthGate>
      <NdaBuilder />
    </AuthGate>
  );
}
