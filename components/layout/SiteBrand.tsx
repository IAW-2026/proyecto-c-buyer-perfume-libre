import Link from "next/link";

export default function SiteBrand() {
  return (
    <Link href="/" className="shrink-0 no-underline">
      <span className="font-serif text-[22px] font-medium tracking-[-0.01em] text-foreground">
        Perfume{" "}
        <em className="italic text-[#85642f] dark:text-accent">Libre</em>
      </span>
    </Link>
  );
}
