"use client";
// Loaded client-only via next/dynamic from Hero, so Motion (used by Magnetic)
// never enters the home page's initial bundle.
import Magnetic from "../ui/magnetic";
import CvLink from "./CvLink";

export default function MagneticCvLink() {
  return (
    <Magnetic strength={0.25} className="inline-block">
      <CvLink />
    </Magnetic>
  );
}
