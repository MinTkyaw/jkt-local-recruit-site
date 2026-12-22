import { useEffect, useRef, useState } from "react";
import { ActionIcon, Box, Group, Portal, Stack, Text } from "@mantine/core";
import {
	IconChevronLeft,
	IconChevronRight,
	IconX,
	IconZoomIn,
	IconZoomOut,
} from "@tabler/icons-react";

interface ImageLightboxProps {
	images: string[];
	currentIndex: number | null;
	onClose: () => void;
	onChangeIndex?: (index: number) => void;
	squareRatio?: boolean;
	altPrefix?: string;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

export default function ImageLightbox({
	images,
	currentIndex,
	onClose,
	onChangeIndex,
	squareRatio = false,
	altPrefix = "Photo",
}: ImageLightboxProps) {
	const [zoom, setZoom] = useState(1);
	const [offset, setOffset] = useState({ x: 0, y: 0 });
	const [dragging, setDragging] = useState(false);

	const dragStartRef = useRef<{
		pointerX: number;
		pointerY: number;
		startX: number;
		startY: number;
	} | null>(null);
	const overlayRef = useRef<HTMLDivElement | null>(null);
	const isOpen = currentIndex !== null && !!images[currentIndex];

	useEffect(() => {
		setZoom(1);
		setOffset({ x: 0, y: 0 });
		setDragging(false);
		dragStartRef.current = null;
	}, [currentIndex]);

	useEffect(() => {
		if (!isOpen) return;
		const prevBodyOverflow = document.body.style.overflow;
		const prevHtmlOverflow = document.documentElement.style.overflow;
		document.body.style.overflow = "hidden";
		document.documentElement.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = prevBodyOverflow;
			document.documentElement.style.overflow = prevHtmlOverflow;
		};
	}, [isOpen]);

	useEffect(() => {
		const el = overlayRef.current;
		if (!isOpen || !el) return;
		const onNativeWheel = (e: WheelEvent) => {
			e.preventDefault();
			e.stopPropagation();
			const delta = e.deltaY < 0 ? 0.2 : -0.2;
			setZoom((prev) => {
				const clamped = Math.min(
					MAX_ZOOM,
					Math.max(MIN_ZOOM, Number((prev + delta).toFixed(2))),
				);
				if (clamped <= 1) {
					setOffset({ x: 0, y: 0 });
				}
				return clamped;
			});
		};
		el.addEventListener("wheel", onNativeWheel, { passive: false });
		return () => el.removeEventListener("wheel", onNativeWheel);
	}, [isOpen]);

	if (!isOpen) {
		return null;
	}

	const hasMultiple = images.length > 1 && !!onChangeIndex;

	function handleZoomChange(nextZoom: number) {
		const clamped = Math.min(
			MAX_ZOOM,
			Math.max(MIN_ZOOM, Number(nextZoom.toFixed(2))),
		);
		setZoom(clamped);
		if (clamped <= 1) {
			setOffset({ x: 0, y: 0 });
		}
	}

	function handlePointerDown(e: React.PointerEvent<HTMLImageElement>) {
		e.stopPropagation();
		if (zoom <= 1) return;
		e.currentTarget.setPointerCapture(e.pointerId);
		setDragging(true);
		dragStartRef.current = {
			pointerX: e.clientX,
			pointerY: e.clientY,
			startX: offset.x,
			startY: offset.y,
		};
	}

	function handlePointerMove(e: React.PointerEvent<HTMLImageElement>) {
		if (!dragging || !dragStartRef.current) return;
		const dx = e.clientX - dragStartRef.current.pointerX;
		const dy = e.clientY - dragStartRef.current.pointerY;
		setOffset({
			x: dragStartRef.current.startX + dx,
			y: dragStartRef.current.startY + dy,
		});
	}

	function handlePointerUp(e: React.PointerEvent<HTMLImageElement>) {
		if (e.currentTarget.hasPointerCapture(e.pointerId)) {
			e.currentTarget.releasePointerCapture(e.pointerId);
		}
		setDragging(false);
		dragStartRef.current = null;
	}

	return (
		<Portal>
			<Box
				ref={overlayRef}
				style={{
					position: "fixed",
					inset: 0,
					backgroundColor: "rgba(15, 23, 42, 0.92)",
					backdropFilter: "blur(4px)",
					zIndex: 2000,
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					padding: 24,
					overflow: "hidden",
					overscrollBehavior: "contain",
					userSelect: "none",
				}}
				onClick={onClose}
			>
				<ActionIcon
					variant="subtle"
					color="gray.0"
					size="xl"
					style={{ position: "absolute", top: 24, right: 24, zIndex: 3 }}
					onClick={(e) => {
						e.stopPropagation();
						onClose();
					}}
					aria-label="Close lightbox"
				>
					<IconX size={28} />
				</ActionIcon>

				{hasMultiple && (
					<>
						<ActionIcon
							variant="subtle"
							color="gray.0"
							size="xl"
							style={{
								position: "absolute",
								left: 24,
								top: "50%",
								transform: "translateY(-50%)",
								zIndex: 3,
							}}
							onClick={(e) => {
								e.stopPropagation();
								onChangeIndex(
									(currentIndex - 1 + images.length) % images.length,
								);
							}}
							aria-label="Previous image"
						>
							<IconChevronLeft size={32} />
						</ActionIcon>

						<ActionIcon
							variant="subtle"
							color="gray.0"
							size="xl"
							style={{
								position: "absolute",
								right: 24,
								top: "50%",
								transform: "translateY(-50%)",
								zIndex: 3,
							}}
							onClick={(e) => {
								e.stopPropagation();
								onChangeIndex((currentIndex + 1) % images.length);
							}}
							aria-label="Next image"
						>
							<IconChevronRight size={32} />
						</ActionIcon>
					</>
				)}

				<img
					src={images[currentIndex]}
					alt={hasMultiple ? `${altPrefix} ${currentIndex + 1}` : altPrefix}
					draggable={false}
					onPointerDown={handlePointerDown}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerUp}
					onPointerCancel={handlePointerUp}
					onClick={(e) => e.stopPropagation()}
					style={{
						...(squareRatio
							? {
									width: "min(80vw, 80vh, 480px)",
									height: "min(80vw, 80vh, 480px)",
									objectFit: "cover",
									borderRadius: 16,
									backgroundColor: "#ffffff",
									boxShadow: "0 20px 40px rgba(0, 0, 0, 0.3)",
								}
							: {
									maxWidth: "85vw",
									maxHeight: "85vh",
									objectFit: "contain",
									borderRadius: 12,
									boxShadow: "0 20px 40px rgba(0, 0, 0, 0.3)",
								}),
						transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
						transition: dragging ? "none" : "transform 120ms ease-out",
						cursor: zoom > 1 ? (dragging ? "grabbing" : "grab") : "default",
						touchAction: "none",
						userSelect: "none",
					}}
				/>

				<Stack
					align="center"
					gap={8}
					onClick={(e) => e.stopPropagation()}
					style={{
						position: "absolute",
						bottom: 24,
						left: "50%",
						transform: "translateX(-50%)",
						zIndex: 3,
					}}
				>
					{hasMultiple && (
						<Text
							style={{
								color: "white",
								fontWeight: 500,
							}}
							size="sm"
						>
							{currentIndex + 1} / {images.length}
						</Text>
					)}

					<Group
						gap={6}
						style={{
							backgroundColor: "rgba(15, 23, 42, 0.78)",
							border: "1px solid rgba(255, 255, 255, 0.18)",
							borderRadius: 999,
							padding: "4px 10px",
						}}
					>
						<ActionIcon
							variant="subtle"
							color="gray.0"
							size="md"
							radius="xl"
							disabled={zoom <= MIN_ZOOM}
							onClick={() => handleZoomChange(zoom - 0.25)}
							aria-label="Zoom out"
						>
							<IconZoomOut size={18} />
						</ActionIcon>
						<Text
							size="xs"
							fw={600}
							c="white"
							w={44}
							ta="center"
							style={{ cursor: zoom > 1 ? "pointer" : "default" }}
							onClick={() => handleZoomChange(1)}
							title={zoom > 1 ? "Reset zoom" : undefined}
						>
							{Math.round(zoom * 100)}%
						</Text>
						<ActionIcon
							variant="subtle"
							color="gray.0"
							size="md"
							radius="xl"
							disabled={zoom >= MAX_ZOOM}
							onClick={() => handleZoomChange(zoom + 0.25)}
							aria-label="Zoom in"
						>
							<IconZoomIn size={18} />
						</ActionIcon>
					</Group>
				</Stack>
			</Box>
		</Portal>
	);
}
