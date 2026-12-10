"use client";

import type { CheckoutPaymentMethod } from "./CourseCheckoutModal";

interface PaymentProviderLogoProps {
  provider: CheckoutPaymentMethod;
  size?: "sm" | "md";
}

export default function PaymentProviderLogo({
  provider,
  size = "md",
}: PaymentProviderLogoProps) {
  if (provider === "humo") {
    return (
      <span
        className={`provider-svg-logo provider-img-logo is-humo size-${size}`}
        aria-label="Humo"
      >
        <img
          src="/assets/aistudio/humo-logo_af55c6d4.png"
          alt="Humo"
          className={`provider-brand-img is-humo size-${size}`}
          loading="lazy"
        />
      </span>
    );
  }

  return (
    <span
      className={`provider-svg-logo provider-img-logo is-visa size-${size}`}
      aria-label="Visa"
    >
      <img
        src="/assets/aistudio/visa_b54ffc6b.png"
        alt="Visa"
        className={`provider-brand-img is-visa size-${size}`}
        loading="lazy"
      />
    </span>
  );
}
