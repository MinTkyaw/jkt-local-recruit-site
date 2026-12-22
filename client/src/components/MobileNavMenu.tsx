import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Box, Portal, Stack, UnstyledButton } from "@mantine/core";

export interface MobileNavItem {
	label: string;
	active: boolean;
	onClick: () => void;
}

interface MobileNavMenuProps {
	opened: boolean;
	onClose: () => void;
	items: MobileNavItem[];
	footer?: ReactNode;
}

export default function MobileNavMenu({
	opened,
	onClose,
	items,
	footer,
}: MobileNavMenuProps) {
	const overlayRef = useRef<HTMLDivElement | null>(null);

	useEffect(() => {
		if (!opened) return;
		document.documentElement.classList.add("mobile-nav-open");

		const preventScroll = (e: Event) => {
			e.preventDefault();
		};
		const el = overlayRef.current;
		el?.addEventListener("wheel", preventScroll, { passive: false });
		el?.addEventListener("touchmove", preventScroll, { passive: false });

		return () => {
			document.documentElement.classList.remove("mobile-nav-open");
			el?.removeEventListener("wheel", preventScroll);
			el?.removeEventListener("touchmove", preventScroll);
		};
	}, [opened]);

	return (
		<Portal>
			<Box
				ref={overlayRef}
				aria-hidden={!opened}
				style={{
					position: "fixed",
					inset: 0,
					paddingTop: 68,
					zIndex: 2000,
					backgroundColor: "#FFFFFF",
					display: "flex",
					flexDirection: "column",
					overscrollBehavior: "contain",
					touchAction: "none",
					transform: opened ? "translateX(0)" : "translateX(100%)",
					visibility: opened ? "visible" : "hidden",
					pointerEvents: opened ? "auto" : "none",
					transition:
						"transform 280ms cubic-bezier(0.22, 1, 0.36, 1), visibility 280ms",
				}}
			>
				<Stack
					justify="center"
					align="center"
					gap="sm"
					px="lg"
					style={{ flex: 1 }}
				>
					{items.map((item) => (
						<UnstyledButton
							key={item.label}
							onClick={() => {
								onClose();
								item.onClick();
							}}
							style={{
								width: "100%",
								maxWidth: 320,
								padding: "14px 20px",
								borderRadius: 12,
								textAlign: "center",
								fontSize: "1.125rem",
								fontWeight: item.active ? 700 : 600,
								color: item.active ? "#16A34A" : "#1E293B",
								backgroundColor: item.active ? "#DCFCE7" : "transparent",
								transition: "background-color 150ms ease, color 150ms ease",
							}}
						>
							{item.label}
						</UnstyledButton>
					))}
					{footer}
				</Stack>
			</Box>
		</Portal>
	);
}
