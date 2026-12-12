"use client";

import { useRouter } from "next/navigation";
import CourseCheckoutModal, {
  CheckoutPaymentMethod,
} from "@/app/components/CourseCheckoutModal";
import { usePortalAuthState } from "@/app/components/HeaderProfileMenu";
import { useAcademyCourses, useCourseBundles } from "@/lib/use-courses";

interface CheckoutScreenProps {
  courseId: string;
  bundleId: string;
  method: string;
  mode?: string;
  duoCode?: string;
}

export default function CheckoutScreen({
  courseId,
  bundleId,
  method,
  mode = "",
  duoCode = "",
}: CheckoutScreenProps) {
  const router = useRouter();
  const courses = useAcademyCourses();
  const bundles = useCourseBundles();
  const { user } = usePortalAuthState();

  const bundle = bundleId
    ? bundles.find((item) => item.id === bundleId) ?? null
    : null;
  const course = bundle
    ? courses.find((item) => item.id === bundle.courseIds[0]) ?? courses[0] ?? null
    : courses.find((item) => item.id === courseId) ?? null;
  const validMethod: CheckoutPaymentMethod | null =
    method === "humo" || method === "visa" ? method : null;
  const validMode: "self" | "duo" | "gift" =
    mode === "duo" || Boolean(duoCode.trim())
      ? "duo"
      : mode === "gift"
        ? "gift"
        : "self";

  if (!course || (bundleId && !bundle)) {
    return (
      <main className="checkout-route-fallback">
        <div className="checkout-route-fallback-card">
          <span className="section-kicker">LEVEL ACADEMY / CHECKOUT</span>
          <h1>Buyurtma ma’lumotlari topilmadi</h1>
          <p>Kursni qayta tanlab, tölov sahifasiga yana bir bor öting.</p>
          <button className="button-primary" onClick={() => router.push("/")}>
            Boş sahifaga qaytiş
          </button>
        </div>
      </main>
    );
  }

  return (
    <CourseCheckoutModal
      isOpen
      course={course}
      bundle={bundle}
      user={user}
      initialMethod={validMethod}
      initialPurchaseMode={validMode}
      initialDuoCode={duoCode.trim() || null}
      onClose={() => router.back()}
    />
  );
}
