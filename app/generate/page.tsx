import { Suspense } from "react";
import Generator from "@/components/Generator";

export const metadata = { title: "Generate a guide · OAuthPath" };

export default function GeneratePage() {
  return (
    <Suspense>
      <Generator />
    </Suspense>
  );
}
