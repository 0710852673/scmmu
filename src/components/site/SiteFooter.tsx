import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { LogoFullWhite } from "./Logo";
import { Facebook, Youtube, MessageCircle, Mail, MapPin, Phone, ArrowUpRight } from "lucide-react";
import { getSiteSettings } from "@/lib/public-data.functions";

function TikTokIcon({ className = "h-4 w-4" }: { className?: string }) {
  return <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true"><path d="M16.5 3a5.5 5.5 0 0 0 4.5 4.4v3a8.5 8.5 0 0 1-4.5-1.4v6.7A6.3 6.3 0 1 1 10.2 9.4v3.2a3.2 3.2 0 1 0 3.3 3.2V3z" /></svg>;
}

export function SiteFooter() {
  const settings = useQuery({ queryKey: ["site-settings"], queryFn: () => getSiteSettings() });
  const s = settings.data;
  const socials = [
    { icon: Facebook, href: s?.facebook_url ?? "#", label: "Facebook" },
    { icon: Youtube, href: s?.youtube_url ?? "#", label: "YouTube" },
    { icon: MessageCircle, href: s?.whatsapp_channel_url ?? "#", label: "WhatsApp Channel" },
    { icon: TikTokIcon, href: s?.tiktok_url ?? "#", label: "TikTok" },
  ];

  return (
    <footer className="site-footer">
      <div className="mx-auto max-w-[88rem] px-6 py-14 md:px-8 md:py-16">
        <div className="grid gap-10 border-b border-media-foreground/15 pb-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <LogoFullWhite width={150} />
            <p className="mt-5 max-w-sm text-sm leading-7 text-media-muted">The student media unit of Sivali Central College — photography, video, live broadcast and storytelling for every event on the school calendar.</p>
            <div className="mt-6 flex items-center gap-2">
              {socials.filter((social) => social.href && social.href !== "#").map((social) => (
                <a key={social.label} href={social.href} target="_blank" rel="noopener noreferrer" aria-label={social.label} className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-media-foreground/20 text-media-muted hover:bg-media-foreground hover:text-media">
                  <social.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          <div className="md:col-span-3">
            <h2 className="text-xs font-semibold text-media-foreground">Explore</h2>
            <ul className="site-footer-links mt-5 grid grid-cols-2 gap-x-5 gap-y-3 text-sm text-media-muted md:grid-cols-1">
              <li><Link to="/about">About</Link></li><li><Link to="/divisions">Divisions</Link></li><li><Link to="/projects">Projects</Link></li><li><Link to="/gallery">Gallery</Link></li><li><Link to="/leadership">Members</Link></li>
            </ul>
          </div>
          <div className="md:col-span-4">
            <h2 className="text-xs font-semibold text-media-foreground">Contact</h2>
            <ul className="mt-5 space-y-3 text-sm text-media-muted">
              <li className="flex items-start gap-3"><Phone className="mt-0.5 h-4 w-4 shrink-0 text-amber" /><a href={s?.whatsapp_url ?? "#"} target="_blank" rel="noopener noreferrer">{s?.whatsapp_number ?? "+94 70 5951050"} <span className="text-xs">· WhatsApp</span></a></li>
              <li className="flex items-start gap-3"><Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber" /><a href={`mailto:${s?.email_address ?? "mediaunit.scc@gmail.com"}`} className="break-all">{s?.email_address ?? "mediaunit.scc@gmail.com"}</a></li>
              <li className="flex items-start gap-3"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber" /><span>{s?.address_line ?? "Media Unit, Sivali Central College, Ratnapura"}</span></li>
            </ul>
            <Link to="/book" className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-media-foreground">Book coverage <ArrowUpRight className="h-4 w-4 text-amber" /></Link>
          </div>
        </div>
        <div className="flex flex-col items-start justify-between gap-2 pt-5 text-xs text-media-muted sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} Sivali Central College Media Unit</span>
          <span>Built by Shehara Geeneth.</span>
        </div>
      </div>
    </footer>
  );
}
