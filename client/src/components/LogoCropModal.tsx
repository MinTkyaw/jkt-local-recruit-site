import { useEffect, useRef, useState } from "react";
import {
	ActionIcon,
	Box,
	Button,
	Group,
	Modal,
	Slider,
	Stack,
	Text,
} from "@mantine/core";
import { IconCheck, IconZoomIn, IconZoomOut } from "@tabler/icons-react";

interface LogoCropModalProps {
	file: File | null;
	onCancel: () => void;
	onCrop: (croppedFile: File, previewUrl: string) => void;
}

const CROP_BOX_SIZE = 220;
const OUTPUT_SIZE = 512;

export default function LogoCropModal({
	file,
	onCancel,
	onCrop,
}: LogoCropModalProps) {
	const [imageUrl, setImageUrl] = useState<string>("");
	const [naturalSize, setNaturalSize] = useState<{
		width: number;
		height: number;
	} | null>(null);
	const [zoom, setZoom] = useState(1);
	const [offset, setOffset] = useState({ x: 0, y: 0 });
	const [dragging, setDragging] = useState(false);
	const [cropping, setCropping] = useState(false);

	const dragStartRef = useRef<{
		pointerX: number;
		pointerY: number;
		startX: number;
		startY: number;
	} | null>(null);
	const imgRef = useRef<HTMLImageElement | null>(null);

	useEffect(() => {
		if (!file) {
			setImageUrl("");
			setNaturalSize(null);
			setZoom(1);
			setOffset({ x: 0, y: 0 });
			return;
		}
		const url = URL.createObjectURL(file);
		setImageUrl(url);
		setNaturalSize(null);
		setZoom(1);
		setOffset({ x: 0, y: 0 });
		return () => URL.revokeObjectURL(url);
	}, [file]);

	const baseScale = naturalSize
		? Math.max(
				CROP_BOX_SIZE / naturalSize.width,
				CROP_BOX_SIZE / naturalSize.height,
			)
		: 1;

	const currentScale = baseScale * zoom;

	function clampOffset(nextX: number, nextY: number, scale: number) {
		if (!naturalSize) return { x: 0, y: 0 };
		const renderedW = naturalSize.width * scale;
		const renderedH = naturalSize.height * scale;
		const maxOffsetX = Math.max(0, (renderedW - CROP_BOX_SIZE) / 2);
		const maxOffsetY = Math.max(0, (renderedH - CROP_BOX_SIZE) / 2);
		return {
			x: Math.min(maxOffsetX, Math.max(-maxOffsetX, nextX)),
			y: Math.min(maxOffsetY, Math.max(-maxOffsetY, nextY)),
		};
	}

	function handleZoomChange(nextZoom: number) {
		const clampedZoom = Math.min(3, Math.max(1, Number(nextZoom.toFixed(2))));
		setZoom(clampedZoom);
		setOffset((prev) =>
			clampOffset(prev.x, prev.y, baseScale * clampedZoom),
		);
	}

	function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
		e.currentTarget.setPointerCapture(e.pointerId);
		setDragging(true);
		dragStartRef.current = {
			pointerX: e.clientX,
			pointerY: e.clientY,
			startX: offset.x,
			startY: offset.y,
		};
	}

	function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
		if (!dragging || !dragStartRef.current) return;
		const dx = e.clientX - dragStartRef.current.pointerX;
		const dy = e.clientY - dragStartRef.current.pointerY;
		setOffset(
			clampOffset(
				dragStartRef.current.startX + dx,
				dragStartRef.current.startY + dy,
				currentScale,
			),
		);
	}

	function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
		if (e.currentTarget.hasPointerCapture(e.pointerId)) {
			e.currentTarget.releasePointerCapture(e.pointerId);
		}
		setDragging(false);
		dragStartRef.current = null;
	}

	function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
		e.preventDefault();
		const delta = e.deltaY < 0 ? 0.1 : -0.1;
		handleZoomChange(zoom + delta);
	}

	async function handleConfirmCrop() {
		if (!file || !naturalSize || !imgRef.current) return;
		setCropping(true);
		try {
			const canvas = document.createElement("canvas");
			canvas.width = OUTPUT_SIZE;
			canvas.height = OUTPUT_SIZE;
			const ctx = canvas.getContext("2d");
			if (!ctx) return;

			const renderedW = naturalSize.width * currentScale;
			const renderedH = naturalSize.height * currentScale;

			const cropLeftInRendered = (renderedW - CROP_BOX_SIZE) / 2 - offset.x;
			const cropTopInRendered = (renderedH - CROP_BOX_SIZE) / 2 - offset.y;

			const sx = Math.max(0, cropLeftInRendered / currentScale);
			const sy = Math.max(0, cropTopInRendered / currentScale);
			const sWidth = Math.min(
				naturalSize.width - sx,
				CROP_BOX_SIZE / currentScale,
			);
			const sHeight = Math.min(
				naturalSize.height - sy,
				CROP_BOX_SIZE / currentScale,
			);

			ctx.drawImage(
				imgRef.current,
				sx,
				sy,
				sWidth,
				sHeight,
				0,
				0,
				OUTPUT_SIZE,
				OUTPUT_SIZE,
			);

			const outputType =
				file.type === "image/png" ? "image/png" : "image/jpeg";
			const blob = await new Promise<Blob | null>((resolve) =>
				canvas.toBlob(resolve, outputType, 0.92),
			);
			if (!blob) return;

			const croppedFile = new File([blob], file.name, { type: outputType });
			const previewUrl = URL.createObjectURL(croppedFile);
			onCrop(croppedFile, previewUrl);
		} finally {
			setCropping(false);
		}
	}

	return (
		<Modal
			opened={!!file}
			onClose={onCancel}
			title="Crop Logo"
			centered
			size="md"
			zIndex={1500}
		>
			<Stack gap="md">
				<Box
					onPointerDown={handlePointerDown}
					onPointerMove={handlePointerMove}
					onPointerUp={handlePointerUp}
					onPointerCancel={handlePointerUp}
					onWheel={handleWheel}
					style={{
						position: "relative",
						width: "100%",
						height: 300,
						backgroundColor: "#0F172A",
						borderRadius: 12,
						overflow: "hidden",
						cursor: dragging ? "grabbing" : "grab",
						touchAction: "none",
						userSelect: "none",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
					}}
				>
					{imageUrl && (
						<img
							ref={imgRef}
							src={imageUrl}
							alt="Crop preview"
							draggable={false}
							onLoad={(e) => {
								const img = e.currentTarget;
								setNaturalSize({
									width: img.naturalWidth,
									height: img.naturalHeight,
								});
							}}
							style={{
								width: naturalSize ? naturalSize.width * currentScale : "auto",
								height: naturalSize
									? naturalSize.height * currentScale
									: "auto",
								maxWidth: "none",
								maxHeight: "none",
								transform: `translate(${offset.x}px, ${offset.y}px)`,
								pointerEvents: "none",
								userSelect: "none",
							}}
						/>
					)}

					{/* 1:1 Logo Crop Frame */}
					<Box
						style={{
							position: "absolute",
							width: CROP_BOX_SIZE,
							height: CROP_BOX_SIZE,
							border: "1px solid rgba(255, 255, 255, 0.75)",
							boxShadow: "0 0 0 9999px rgba(15, 23, 42, 0.62)",
							pointerEvents: "none",
						}}
					>
						<Box
							style={{
								position: "absolute",
								top: -2,
								left: -2,
								width: 14,
								height: 14,
								borderTop: "3px solid #ffffff",
								borderLeft: "3px solid #ffffff",
							}}
						/>
						<Box
							style={{
								position: "absolute",
								top: -2,
								right: -2,
								width: 14,
								height: 14,
								borderTop: "3px solid #ffffff",
								borderRight: "3px solid #ffffff",
							}}
						/>
						<Box
							style={{
								position: "absolute",
								bottom: -2,
								left: -2,
								width: 14,
								height: 14,
								borderBottom: "3px solid #ffffff",
								borderLeft: "3px solid #ffffff",
							}}
						/>
						<Box
							style={{
								position: "absolute",
								bottom: -2,
								right: -2,
								width: 14,
								height: 14,
								borderBottom: "3px solid #ffffff",
								borderRight: "3px solid #ffffff",
							}}
						/>
					</Box>
				</Box>

				<Group gap="xs" align="center">
					<ActionIcon
						variant="subtle"
						color="gray"
						onClick={() => handleZoomChange(zoom - 0.15)}
						disabled={zoom <= 1}
						aria-label="Zoom out"
					>
						<IconZoomOut size={18} />
					</ActionIcon>
					<Slider
						style={{ flex: 1 }}
						min={1}
						max={3}
						step={0.05}
						value={zoom}
						onChange={handleZoomChange}
						color="green"
						label={(v) => `${Math.round(v * 100)}%`}
					/>
					<ActionIcon
						variant="subtle"
						color="gray"
						onClick={() => handleZoomChange(zoom + 0.15)}
						disabled={zoom >= 3}
						aria-label="Zoom in"
					>
						<IconZoomIn size={18} />
					</ActionIcon>
					<Text size="xs" c="dimmed" w={44} ta="right">
						{Math.round(zoom * 100)}%
					</Text>
				</Group>

				<Text size="xs" c="dimmed" ta="center">
					Drag image to reposition and use slider or scroll wheel to zoom.
				</Text>

				<Group justify="flex-end" gap="sm" mt="xs">
					<Button
						variant="default"
						className="btn-modal-cancel"
						radius="md"
						onClick={onCancel}
					>
						Cancel
					</Button>
					<Button
						className="btn-primary"
						radius="md"
						leftSection={<IconCheck size={16} />}
						onClick={handleConfirmCrop}
						loading={cropping}
						disabled={!naturalSize}
					>
						Crop
					</Button>
				</Group>
			</Stack>
		</Modal>
	);
}
