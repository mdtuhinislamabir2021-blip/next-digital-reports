import { Suspense } from "react";
import { ForgotPasswordScreen } from "@/screens/LoginScreen";
import { requestPasswordReset } from "../actions";

async function Forgot({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  return <ForgotPasswordScreen action={requestPasswordReset} linkError={sp.error === "link"} />;
}

export default function Page(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Suspense>
      <Forgot searchParams={props.searchParams} />
    </Suspense>
  );
}
