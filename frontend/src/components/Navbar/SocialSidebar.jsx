export default function SocialSidebar() {
  return (
    <div className="fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 xl:flex">
      <div className="flex flex-col items-center gap-8 text-sm text-white">
        <span
          className="rotate-[-90deg] whitespace-nowrap transition hover:text-[#FF2E0F]"
        >
          Whatsapp
        </span>

        <div className="h-6 w-[2px] bg-[#FF2E0F]" />

        <span
          className="rotate-[-90deg] whitespace-nowrap transition hover:text-[#FF2E0F]"
        >
          Instagram
        </span>

        <div className="h-6 w-[2px] bg-[#FF2E0F]" />

        <span
          className="rotate-[-90deg] whitespace-nowrap transition hover:text-[#FF2E0F]"
        >
          Facebook
        </span>

        <div className="h-6 w-[2px] bg-[#FF2E0F]" />

        <span
          className="rotate-[-90deg] whitespace-nowrap transition hover:text-[#FF2E0F]"
        >
          LinkedIn
        </span>
      </div>
    </div>
  );
}
