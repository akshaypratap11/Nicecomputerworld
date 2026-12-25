"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Menu, MessageCircle, Search, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { getWhatsAppUrl, siteConfig } from "@/lib/site-config";
import { buttonVariants } from "@/components/ui/button";
import { BrandLogo } from "./BrandLogo";

const emptySubscribe = () => () => {};

const NAV_LINKS = [
	{ label: "Home", href: "/" },
	...siteConfig.navItems,
];

export function Header() {
	const pathname = usePathname();
	const router = useRouter();
	const mounted = React.useSyncExternalStore(
		emptySubscribe,
		() => true,
		() => false
	);
	const [menuOpenPath, setMenuOpenPath] = React.useState<string | null>(null);
	const [searchQuery, setSearchQuery] = React.useState("");
	const [hoveredKey, setHoveredKey] = React.useState<string | null>(null);
	const menuOpen = menuOpenPath === pathname;
	const prefersReducedMotion = useReducedMotion();

	React.useEffect(() => {
		if (!menuOpen) return;

		const handleKeyDown = (event: KeyboardEvent) => {
			if (event.key === "Escape") {
				setMenuOpenPath(null);
			}
		};

		const originalOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		window.addEventListener("keydown", handleKeyDown);

		return () => {
			document.body.style.overflow = originalOverflow;
			window.removeEventListener("keydown", handleKeyDown);
		};
	}, [menuOpen]);

	const whatsAppUrl = getWhatsAppUrl();

	const isRouteActive = (href: string) => {
		if (!mounted) return false;
		if (href.includes("?")) return false;
		if (href === "/") return pathname === "/";
		return pathname === href || pathname.startsWith(`${href}/`);
	};

	const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		const query = searchQuery.trim();
		router.push(query ? `/laptops?q=${encodeURIComponent(query)}` : "/laptops");
	};

	return (
		<header className="sticky top-0 z-40 border-b border-[#F1F2F6] bg-white/95 backdrop-blur-md">
			<div className="mx-auto flex h-[72px] max-w-[1400px] items-center gap-6 px-4 sm:px-6 lg:px-8">
				<div className="flex shrink-0 items-center">
					<Link
						href="/"
						className="inline-flex items-center rounded-[var(--radius-control)] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
					>
						<BrandLogo />
					</Link>
				</div>

				<nav
					aria-label="Primary"
					onMouseLeave={() => setHoveredKey(null)}
					className="hidden items-center gap-1 lg:flex"
				>
					{NAV_LINKS.map((item) => {
						const itemKey = `${item.label}-${item.href}`;
						const active = isRouteActive(item.href);
						const isHighlighted = hoveredKey ? hoveredKey === itemKey : active;
						const showChevron = "showChevron" in item ? item.showChevron !== false : item.href !== "/";
						return (
							<Link
								key={itemKey}
								href={item.href}
								aria-current={active ? "page" : undefined}
								onMouseEnter={() => setHoveredKey(itemKey)}
								onFocus={() => setHoveredKey(itemKey)}
								onBlur={() => setHoveredKey(null)}
								className={cn(
									"relative inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-semibold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
									isHighlighted ? "text-white" : "text-[#1A2B2E] hover:text-[#111111]"
								)}
							>
								{isHighlighted ? (
									<motion.span
										layoutId="navbar-active-pill"
										transition={
											prefersReducedMotion
												? { duration: 0 }
												: { type: "spring", stiffness: 400, damping: 32 }
										}
										className="absolute inset-0 rounded-full bg-[#2948FF] shadow-[0_6px_16px_-4px_rgba(41,72,255,0.5)]"
										aria-hidden="true"
									/>
								) : null}
								<span className="relative z-10">{item.label}</span>
								{showChevron ? (
									<ChevronDown
										className={cn(
											"relative z-10 h-3.5 w-3.5 transition-colors duration-200",
											isHighlighted ? "text-white/80" : "text-[#6B6B6B]"
										)}
										aria-hidden="true"
									/>
								) : null}
							</Link>
						);
					})}
				</nav>

				<form onSubmit={submitSearch} className="ml-auto hidden min-w-0 max-w-[380px] flex-1 md:block">
					<label className="relative block">
						<Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5D5D5D]" aria-hidden="true" />
						<input
							value={searchQuery}
							onChange={(event) => setSearchQuery(event.target.value)}
							placeholder="Search for products..."
							aria-label="Search for products"
							className="h-11 w-full rounded-full border border-[#E2E6F0] bg-white pl-11 pr-4 text-sm text-ink outline-none transition-colors placeholder:text-[#64748B] focus:border-[#2948FF]/50 focus:bg-white"
						/>
					</label>
				</form>

				<div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0 lg:hidden">
					<button
						type="button"
						onClick={() => setMenuOpenPath((prev) => (prev === pathname ? null : pathname))}
						aria-expanded={menuOpen}
						aria-controls="mobile-navigation-drawer"
						aria-label={menuOpen ? "Close menu" : "Open menu"}
						className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-line bg-white text-ink lg:hidden"
					>
						{menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
					</button>
				</div>
			</div>

			{/* Mobile navigation drawer */}
			<AnimatePresence>
				{menuOpen ? (
					<>
						<motion.div
							initial={{ opacity: 0 }}
							animate={{ opacity: 1 }}
							exit={{ opacity: 0 }}
							transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
							className="fixed inset-x-0 top-[72px] bottom-0 z-30 bg-black/30 md:hidden"
							aria-hidden="true"
							onClick={() => setMenuOpenPath(null)}
						/>
						<motion.nav
							id="mobile-navigation-drawer"
							aria-label="Mobile navigation"
							initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
							animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
							exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
							transition={{
								duration: prefersReducedMotion ? 0 : 0.18,
								ease: "easeOut",
							}}
							className="fixed inset-x-0 top-[72px] z-40 border-b border-line bg-white px-4 pt-3 pb-6 shadow-[var(--shadow-elevated)] md:hidden"
						>
							<form onSubmit={submitSearch} className="mb-3 md:hidden">
								<label className="relative block">
									<Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[#5D5D5D]" aria-hidden="true" />
									<input
										value={searchQuery}
										onChange={(event) => setSearchQuery(event.target.value)}
										placeholder="Search for products..."
										aria-label="Search for products"
										className="h-11 w-full rounded-full border border-transparent bg-[#F4F4F5] pl-11 pr-4 text-sm text-ink outline-none placeholder:text-[#8A8A8A] focus:border-[#D6D6D8] focus:bg-white"
									/>
								</label>
							</form>
							<ul className="flex flex-col divide-y divide-line">
								{NAV_LINKS.map((item) => {
									const active = isRouteActive(item.href);

									return (
										<li key={`${item.label}-${item.href}`}>
											<Link
												href={item.href}
												onClick={() => setMenuOpenPath(null)}
												aria-current={active ? "page" : undefined}
												className={cn(
													"flex h-12 items-center justify-between px-1 text-base font-medium transition-colors",
													active ? "text-ink font-semibold" : "text-muted hover:text-ink"
												)}
											>
												<span>{item.label}</span>
												{active ? (
													<span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden="true" />
												) : null}
											</Link>
										</li>
									);
								})}
							</ul>

							<div className="mt-5 flex flex-col gap-2.5">
								<a
									href={whatsAppUrl}
									target="_blank"
									rel="noopener noreferrer"
									className={buttonVariants({
										variant: "primary",
										size: "lg",
										fullWidth: true,
									})}
								>
									<MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
									<span>Message on WhatsApp</span>
								</a>
								<a
									href={siteConfig.phoneHref}
									className={buttonVariants({
										variant: "outline",
										size: "lg",
										fullWidth: true,
									})}
								>
									<span>Call {siteConfig.phoneDisplay}</span>
								</a>
							</div>
						</motion.nav>
					</>
				) : null}
			</AnimatePresence>
		</header>
	);
}
