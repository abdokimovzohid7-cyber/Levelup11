import CheckoutScreen from "./CheckoutScreen";

interface CheckoutPageProps {
  searchParams: Promise<{
    course?: string;
    bundle?: string;
    method?: string;
    mode?: string;
    duo?: string;
  }>;
}

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const params = await searchParams;
  return (
    <CheckoutScreen
      courseId={params.course ?? ""}
      bundleId={params.bundle ?? ""}
      method={params.method ?? ""}
      mode={params.mode ?? ""}
      duoCode={params.duo ?? ""}
    />
  );
}
