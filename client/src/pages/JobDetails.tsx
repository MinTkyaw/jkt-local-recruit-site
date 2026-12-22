import { API_HOST } from "../config/api";
import {
	Text,
	Title,
	Loader,
	Stack,
	Divider,
	Grid,
	Paper,
	Group,
	Badge,
	Button,
	Avatar,
	AppShell,
	Container,
	Box,
	Anchor,
	SimpleGrid,
	Modal,
	ActionIcon,
	Table,
	UnstyledButton,
} from "@mantine/core";
import PageLoader from "../components/PageLoader";
import ImageLightbox from "../components/ImageLightbox";
import classes from "./JobDetails.module.css";

import { useEffect, useState } from "react";
import { useMediaQuery } from "@mantine/hooks";
import { useParams, useNavigate, useLocation } from "react-router-dom";
// Added icons for location, salary & phone number from @tabler/icons-react
import {
	IconMapPin,
	IconWorld,
	IconCash,
	IconCalendar,
	IconPhone,
	IconChevronRight,
	IconArrowBack,
	IconCheck,
	IconMaximize,
} from "@tabler/icons-react";

// Import from types/job.ts
import { JobDetail } from "../types/job";
import "../components/RichTextarea.css";
import { ClientAppShell } from "../components/ClientSiteHeader";
import ClientSiteFooter from "../components/ClientSiteFooter";
import { getCurrentAdmin } from "../utils/auth";

export interface JobDetailsProps {
	isPreview?: boolean;
}

function JobDetails({ isPreview: isPreviewProp }: JobDetailsProps) {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const location = useLocation();
	const admin = getCurrentAdmin();

	const previewState = location.state as {
		previewJob?: JobDetail;
		returnUrl?: string;
		isEdit?: boolean;
		jobId?: number | string;
		draftPayload?: any;
		editDraft?: any;
	} | null;

	const isPreview = Boolean(isPreviewProp || previewState?.previewJob);

	// Use JobDetail type in useState
	const [job, setJob] = useState<JobDetail | null>(null);
	const [loading, setLoading] = useState<boolean>(true);
	const [publishing, setPublishing] = useState<boolean>(false);
	// Id of the job's company. null until it is found (see the effect below).
	const [companyId, setCompanyId] = useState<number | null>(null);
	const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
	const [logoLightboxOpen, setLogoLightboxOpen] = useState(false);
	const [isBackHovered, setIsBackHovered] = useState<boolean>(false);
	const isMobile = useMediaQuery("(max-width: 576px)");

	useEffect(() => {
		window.scrollTo(0, 0);
	}, []);

	useEffect(() => {
		if (isPreview) {
			if (previewState?.previewJob) {
				setJob(previewState.previewJob);
				setLoading(false);
			} else {
				try {
					const cached = sessionStorage.getItem("job_preview_data");
					if (cached) {
						setJob(JSON.parse(cached));
					}
				} catch {}
				setLoading(false);
			}
			return;
		}

		if (!id) return;

		fetch(`${API_HOST}/api/jobs/${id}`)
			.then((res) => res.json())
			.then((data: JobDetail) => {
				setJob(data);
				setLoading(false);
			})
			.catch(() => setLoading(false));
	}, [id, isPreview]);

	// The job data has the company's name but not its id, so the id is found by name
	// in the public companies list. It is only needed to open the company page.
	useEffect(() => {
		const name = job?.company?.trim().toLowerCase();
		if (!name) return;

		let isMounted = true;
		fetch(`${API_HOST}/api/company-display/public`)
			.then((res) => (res.ok ? res.json() : []))
			.then((list: { id: number; name: string }[]) => {
				const match = Array.isArray(list)
					? list.find((c) => c.name.trim().toLowerCase() === name)
					: undefined;
				if (isMounted) setCompanyId(match ? match.id : null);
			})
			.catch(() => {
				// the card simply stays not clickable
			});

		return () => {
			isMounted = false;
		};
	}, [job?.company]);

	const handleBackToEdit = () => {
		const defaultUrl = previewState?.isEdit
			? `/admin/jobs/${previewState.jobId}/edit`
			: "/admin/jobs/new";
		const returnUrl = previewState?.returnUrl || defaultUrl;
		navigate(returnUrl, {
			state: {
				draft: previewState?.editDraft || previewState?.draftPayload,
				fromPreview: true,
			},
		});
	};

	const handleConfirmPublish = async () => {
		if (!previewState?.draftPayload) {
			handleBackToEdit();
			return;
		}

		setPublishing(true);
		try {
			if (previewState.isEdit && previewState.jobId) {
				const res = await fetch(
					`${API_HOST}/api/jobs/${previewState.jobId}`,
					{
						method: "PUT",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(previewState.draftPayload),
					},
				);
				if (!res.ok) throw new Error("Save failed");
				try {
					sessionStorage.removeItem(
						`admin_job_edit_draft_${previewState.jobId}`,
					);
					sessionStorage.removeItem("job_preview_data");
				} catch {}
				navigate("/dashboard", {
					state: {
						highlightId: Number(previewState.jobId),
						successType: "edit",
						jobTitle: previewState.draftPayload?.title || "",
					},
				});
			} else {
				const res = await fetch(`${API_HOST}/api/jobs`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(previewState.draftPayload),
				});
				if (!res.ok) throw new Error("Create failed");
				const createdJob = await res.json().catch(() => null);
				try {
					sessionStorage.removeItem("admin_job_create_draft");
					sessionStorage.removeItem("job_preview_data");
				} catch {}
				navigate("/dashboard", {
					state: {
						highlightId: createdJob?.id,
						successType: "create",
						jobTitle: previewState.draftPayload?.title || "",
					},
				});
			}
		} catch (err) {
			console.error(err);
			alert("Failed to publish job. Please try again.");
		} finally {
			setPublishing(false);
		}
	};

	if (loading) return <PageLoader fullScreen />;

	if (!job)
		return (
			<Container size="lg" py={100}>
				<Text size="xl" fw={700}>
					{isPreview ? "No preview data available" : "Job not found"}
				</Text>
				<Button
					mt="md"
					color="green"
					onClick={() => (isPreview ? handleBackToEdit() : navigate("/jobs"))}
				>
					{isPreview ? "Back to Edit" : "Back to Jobs"}
				</Button>
			</Container>
		);

	const companyName = job.company ?? "Unknown Company";
	// The About Company card opens the company page (not in preview mode)
	const canOpenCompany = !isPreview && companyId !== null;
	return (
		<ClientAppShell
			padding="md"
			rightAction={
				!admin && (
					<Button
						size="sm"
						className="btn-primary"
						radius="md"
						style={{ height: 38, padding: "0 20px" }}
						disabled={isPreview}
						title={isPreview ? "Disabled in preview mode" : undefined}
						onClick={() => !isPreview && navigate(`/jobs/${id}/apply`)}
					>
						{isPreview ? "Apply Now (Preview)" : "Apply Now"}
					</Button>
				)
			}
		>
			{/* --- PREVIEW BANNER --- */}
			{isPreview && (
				<Paper
					bg="var(--color-primary-base, #16A34A)"
					c="white"
					py="xs"
					px="md"
					radius={0}
					shadow="sm"
					style={{
						position: "sticky",
						top: 60,
						zIndex: 100,
						borderBottom: "1px solid #15803D",
					}}
				>
					<Container size="lg">
						<Group justify="space-between" align="center" wrap="wrap" gap="sm">
							<Group gap="xs">
								<Badge color="white" c="#16A34A" variant="filled" size="md">
									PREVIEW MODE
								</Badge>
								<Text size="sm" fw={500} c="white">
									This is a live preview of how this job post will look to
									applicants.
								</Text>
							</Group>
							<Group gap="xs">
								<Button
									className="preview-confirm-btn"
									size="sm"
									radius="md"
									leftSection={<IconCheck size={16} />}
									loading={publishing}
									onClick={handleConfirmPublish}
								>
									{previewState?.isEdit
										? "Confirm & Save Changes"
										: "Confirm & Add Job Post"}
								</Button>
							</Group>
						</Group>
					</Container>
				</Paper>
			)}

			{/* --- MAIN CONTENT --- */}
			<AppShell.Main bg="gray.0">
				<Container size="lg" py="xl">
					<Group justify="flex-end" mb="md">
						<Button
							className="btn-primary"
							radius="md"
							size="sm"
							leftSection={<IconArrowBack size={16} color="#FFFFFF" />}
							style={{
								backgroundColor: isBackHovered
									? "var(--color-primary-hover, #15803D)"
									: "var(--color-primary-base, #16A34A)",
								color: "#FFFFFF",
								border: "none",
								transition: "background-color 0.2s ease",
							}}
							onMouseEnter={() => setIsBackHovered(true)}
							onMouseLeave={() => setIsBackHovered(false)}
							onClick={() => {
								if (isPreview) {
									handleBackToEdit();
								} else {
									navigate("/jobs");
								}
							}}
						>
							{isPreview ? "Back to Edit" : "Back to Jobs"}
						</Button>
					</Group>

					{/* Unified Header Card: Logo + View company profile on top, Title + Company & Phone below, then 2x2 details */}
					<Paper
						shadow="sm"
						radius="md"
						withBorder
						bg="white"
						p="xl"
						className={canOpenCompany ? classes.aboutCompanyCard : undefined}
						style={{ borderColor: "#E2E8F0" }}
					>
						{/* Top Header Row: Left is larger Company Logo + Title/Company/Phone beside it; Right is View company profile link */}
						<Group
							justify="space-between"
							align="flex-start"
							wrap="wrap"
							gap="md"
						>
							<Group
								gap="md"
								align="center"
								wrap="nowrap"
								style={{ flex: 1, minWidth: 240 }}
							>
								{(() => {
									const logoUrl = job.logo
										? job.logo.startsWith("http")
											? job.logo
											: `${API_HOST}${job.logo}`
										: undefined;
									return (
										<Box
											className={logoUrl ? "gallery-photo-card" : undefined}
											onClick={() => logoUrl && setLogoLightboxOpen(true)}
											style={{
												position: "relative",
												width: 88,
												height: 88,
												borderRadius: "var(--mantine-radius-md)",
												overflow: "hidden",
												cursor: logoUrl ? "pointer" : "default",
												flexShrink: 0,
											}}
										>
											<Avatar
												src={logoUrl}
												alt={companyName}
												radius="md"
												size={88}
												color="green"
												style={{ width: "100%", height: "100%" }}
											>
												{companyName.slice(0, 2).toUpperCase()}
											</Avatar>
											{logoUrl && (
												<Box
													className="gallery-photo-overlay"
													style={{
														position: "absolute",
														inset: 0,
														backgroundColor: "rgba(15, 23, 42, 0.35)",
														display: "flex",
														alignItems: "center",
														justifyContent: "center",
														pointerEvents: "none",
													}}
												>
													<Box
														style={{
															width: 32,
															height: 32,
															borderRadius: "50%",
															backgroundColor: "rgba(15, 23, 42, 0.65)",
															display: "flex",
															alignItems: "center",
															justifyContent: "center",
															color: "#ffffff",
														}}
													>
														<IconMaximize size={16} />
													</Box>
												</Box>
											)}
										</Box>
									);
								})()}

								<Stack gap={4} style={{ flex: 1, minWidth: 0 }}>
									<Title order={1} fz={{ base: 20, sm: 24 }} lh={1.25}>
										{job.title}
									</Title>
									<Group gap="xs" align="center" wrap="wrap">
										<Text
											size="md"
											className={classes.aboutCompanyName}
											onClick={
												canOpenCompany
													? () =>
															navigate(`/companies/${companyId}`, {
																state: { fromJobDetails: true, jobId: id },
															})
													: undefined
											}
											style={{ cursor: canOpenCompany ? "pointer" : "default" }}
										>
											{companyName}
										</Text>
										{job.companyPhone && (
											<>
												<Text size="sm" c="#cbd5e1">
													•
												</Text>
												<Group gap={4} wrap="nowrap">
													<IconPhone size={14} color="#64748b" />
													<Text size="sm" c="#64748b">
														{job.companyPhone}
													</Text>
												</Group>
											</>
										)}
									</Group>
								</Stack>
							</Group>

							{canOpenCompany && (
								<UnstyledButton
									onClick={() =>
										navigate(`/companies/${companyId}`, {
											state: { fromJobDetails: true, jobId: id },
										})
									}
									className={classes.viewCompanyBtn}
								>
									<Text size="sm" fw={600} c="#16A34A">
										View company profile
									</Text>
									<span
										className={classes.viewCompanyChevrons}
										aria-hidden="true"
									>
										<IconChevronRight
											size={15}
											stroke={2.3}
											color="#16A34A"
											className={`${classes.viewCompanyChevron} ${classes.viewCompanyChevron1}`}
										/>
										<IconChevronRight
											size={15}
											stroke={2.3}
											color="#16A34A"
											className={`${classes.viewCompanyChevron} ${classes.viewCompanyChevron2}`}
										/>
										<IconChevronRight
											size={15}
											stroke={2.3}
											color="#16A34A"
											className={`${classes.viewCompanyChevron} ${classes.viewCompanyChevron3}`}
										/>
									</span>
								</UnstyledButton>
							)}
						</Group>

						<Divider my="lg" color="#f1f5f9" />

						<SimpleGrid cols={{ base: 1, sm: 2 }} spacing="lg">
							<Group gap="sm" wrap="nowrap" align="center">
								<IconMapPin
									size={18}
									stroke={1.8}
									color="#475569"
									style={{ flexShrink: 0 }}
								/>
								<Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
									<Text size="xs" fw={500} c="#94a3b8" lh={1.3}>
										Location
									</Text>
									<Text size="sm" fw={500} c="#0f172a" lh={1.4}>
										{job.location?.replace(/^Branch \d+,\s*/i, "") || "N/A"}
									</Text>
								</Stack>
							</Group>

							<Group gap="sm" wrap="nowrap" align="center">
								<IconWorld
									size={18}
									stroke={1.8}
									color="#475569"
									style={{ flexShrink: 0 }}
								/>
								<Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
									<Text size="xs" fw={500} c="#94a3b8" lh={1.3}>
										Region
									</Text>
									<Text size="sm" fw={500} c="#0f172a" lh={1.4}>
										{job.countryName ?? "N/A"}
									</Text>
								</Stack>
							</Group>

							<Group gap="sm" wrap="nowrap" align="center">
								<IconCash
									size={18}
									stroke={1.8}
									color="#475569"
									style={{ flexShrink: 0 }}
								/>
								<Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
									<Text size="xs" fw={500} c="#94a3b8" lh={1.3}>
										{job.salaryType && job.salaryType !== "Negotiable"
											? `${job.salaryType} Salary`
											: "Salary"}
									</Text>
									<Text size="sm" fw={500} c="#0f172a" lh={1.4}>
										{job.salaryType === "Negotiable"
											? "Negotiable"
											: `${job.salaryMin !== null && job.salaryMin !== undefined ? job.salaryMin.toLocaleString() : "N/A"} ${job.currency || "MMK"} – ${job.salaryMax !== null && job.salaryMax !== undefined ? job.salaryMax.toLocaleString() : "N/A"} ${job.currency || "MMK"}`}
									</Text>
								</Stack>
							</Group>

							<Group gap="sm" wrap="nowrap" align="center">
								<IconCalendar
									size={18}
									stroke={1.8}
									color="#475569"
									style={{ flexShrink: 0 }}
								/>
								<Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
									<Text size="xs" fw={500} c="#94a3b8" lh={1.3}>
										Post Duration
									</Text>
									<Text size="sm" fw={500} c="#0f172a" lh={1.4}>
										{job.startDate && job.endDate
											? `${new Date(job.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} – ${new Date(job.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
											: job.endDate
												? `Deadline: ${new Date(job.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
												: "Duration not specified"}
									</Text>
								</Stack>
							</Group>
						</SimpleGrid>
					</Paper>

					<Stack gap="xl" mt="xl">
						<Paper p="xl" radius="md" withBorder bg="white">
							<Title order={3} mb="sm">
								Job Description
							</Title>
							{job.description ? (
								<Box
									className="rich-content-display"
									c="black"
									style={{
										whiteSpace: "pre-wrap",
										lineHeight: 1.6,
										color: "#000000",
									}}
									dangerouslySetInnerHTML={{ __html: job.description }}
								/>
							) : (
								<Text c="dimmed" fs="italic">
									No description provided for this position
								</Text>
							)}
						</Paper>

						{job.requirements && (
							<Paper p="xl" radius="md" withBorder bg="white">
								<Title order={3} mb="sm">
									Job Requirements
								</Title>
								<Box
									className="rich-content-display"
									c="black"
									style={{
										whiteSpace: "pre-wrap",
										lineHeight: 1.6,
										color: "#000000",
									}}
									dangerouslySetInnerHTML={{ __html: job.requirements }}
								/>
							</Paper>
						)}

						{job.properties &&
							job.properties.length > 0 &&
							job.properties.map((prop) => (
								<Paper key={prop.id} p="xl" radius="md" withBorder bg="white">
									<Title order={3} mb="sm">
										{prop.jobPropertyKey}
									</Title>
									<Box
										c="black"
										className="rich-content-display"
										style={{
											whiteSpace: "pre-wrap",
											lineHeight: 1.6,
											color: "#000000",
										}}
										dangerouslySetInnerHTML={{ __html: prop.body }}
									/>
								</Paper>
							))}
					</Stack>

					{job.skillsByCategory && job.skillsByCategory.length > 0 && (
						<Paper p="xl" radius="md" withBorder bg="white" mt="xl">
							<Title order={3} mb="sm">
								Required Skills
							</Title>
							{isMobile ? (
								<Stack gap="sm">
									{job.skillsByCategory.map((row) => (
										<Paper
											key={row.category}
											withBorder
											radius="md"
											p="md"
											bg="#FFFFFF"
											style={{ borderColor: "#E2E8F0" }}
										>
											<Stack gap="xs">
												<Text size="sm" fw={700} c="#16A34A">
													{row.category}
												</Text>
												<Box>
													<Text size="xs" fw={600} c="#64748B">
														Required
													</Text>
													<Text size="sm" c="#000000">
														{row.required.length > 0
															? row.required.join(", ")
															: "—"}
													</Text>
												</Box>
												<Box>
													<Text size="xs" fw={600} c="#64748B">
														Preferred
													</Text>
													<Text size="sm" c="#000000">
														{row.preferred.length > 0
															? row.preferred.join(", ")
															: "—"}
													</Text>
												</Box>
											</Stack>
										</Paper>
									))}
								</Stack>
							) : (
								<Table.ScrollContainer minWidth={560}>
									<Table
										className={classes.skillsTable}
										withRowBorders={false}
										style={{ color: "#000000" }}
									>
										<Table.Thead>
											<Table.Tr>
												<Table.Th>Category</Table.Th>
												<Table.Th>Required</Table.Th>
												<Table.Th>Preferred</Table.Th>
											</Table.Tr>
										</Table.Thead>
										<Table.Tbody>
											{job.skillsByCategory.map((row) => (
												<Table.Tr key={row.category}>
													<Table.Td fw={600} style={{ color: "#000000" }}>
														{row.category}
													</Table.Td>
													<Table.Td style={{ color: "#000000" }}>
														{row.required.length > 0
															? row.required.join(", ")
															: "—"}
													</Table.Td>
													<Table.Td style={{ color: "#000000" }}>
														{row.preferred.length > 0
															? row.preferred.join(", ")
															: "—"}
													</Table.Td>
												</Table.Tr>
											))}
										</Table.Tbody>
									</Table>
								</Table.ScrollContainer>
							)}
						</Paper>
					)}

					{job.images && job.images.length > 0 && (
						<Paper shadow="sm" radius="md" withBorder p="xl" mt="xl">
							{(() => {
								const imgs = job.images;
								const count = imgs.length;

								const renderImg = (
									img: string,
									index: number,
									height: number,
									span?: number,
									overlay?: number,
								) => (
									<Box
										key={img}
										className={!overlay ? "gallery-photo-card" : undefined}
										style={{
											position: "relative",
											cursor: "pointer",
											borderRadius: 8,
											overflow: "hidden",
											height,
											gridColumn: `span ${span || 1}`,
										}}
										onClick={() => setLightboxIndex(index)}
									>
										<img
											src={`${API_HOST}${img}`}
											alt={`Photo ${index + 1}`}
											style={{
												width: "100%",
												height: "100%",
												objectFit: "cover",
												display: "block",
											}}
										/>
										{!overlay && (
											<Box
												className="gallery-photo-overlay"
												style={{
													position: "absolute",
													inset: 0,
													backgroundColor: "rgba(15, 23, 42, 0.35)",
													display: "flex",
													alignItems: "center",
													justifyContent: "center",
													pointerEvents: "none",
												}}
											>
												<Box
													style={{
														width: 36,
														height: 36,
														borderRadius: "50%",
														backgroundColor: "rgba(15, 23, 42, 0.65)",
														display: "flex",
														alignItems: "center",
														justifyContent: "center",
														color: "#ffffff",
													}}
												>
													<IconMaximize size={18} />
												</Box>
											</Box>
										)}
										{overlay && overlay > 0 && (
											<Box
												style={{
													position: "absolute",
													inset: 0,
													backgroundColor: "rgba(0,0,0,0.55)",
													display: "flex",
													alignItems: "center",
													justifyContent: "center",
													color: "white",
													fontWeight: 700,
													fontSize: 18,
												}}
											>
												+{overlay}
											</Box>
										)}
									</Box>
								);

								if (count === 1) {
									return renderImg(imgs[0], 0, 400);
								}

								if (count === 2) {
									return (
										<SimpleGrid cols={2} spacing="sm">
											{imgs.map((img, i) => renderImg(img, i, 300))}
										</SimpleGrid>
									);
								}

								if (count === 3) {
									return (
										<SimpleGrid cols={3} spacing="sm">
											{imgs.map((img, i) => renderImg(img, i, 260))}
										</SimpleGrid>
									);
								}

								if (count === 4) {
									return (
										<SimpleGrid cols={2} spacing="sm">
											{imgs.map((img, i) => renderImg(img, i, 220))}
										</SimpleGrid>
									);
								}

								// 5+: main photo + 4 tiles, last tile gets "+N" overlay if more remain
								const visibleRest = imgs.slice(1, 5);
								const extraCount = count - 5;

								return (
									<SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm">
										{renderImg(imgs[0], 0, 175, 2)}
										{visibleRest.map((img, i) =>
											renderImg(
												img,
												i + 1,
												175,
												undefined,
												i === visibleRest.length - 1 ? extraCount : undefined,
											),
										)}
									</SimpleGrid>
								);
							})()}
						</Paper>
					)}

					<ImageLightbox
						images={
							job.logo
								? [
										job.logo.startsWith("http")
											? job.logo
											: `${API_HOST}${job.logo}`,
									]
								: []
						}
						currentIndex={logoLightboxOpen ? 0 : null}
						onClose={() => setLogoLightboxOpen(false)}
						squareRatio
						altPrefix={companyName}
					/>

					<ImageLightbox
						images={(job.images || []).map((img) => `${API_HOST}${img}`)}
						currentIndex={lightboxIndex}
						onClose={() => setLightboxIndex(null)}
						onChangeIndex={setLightboxIndex}
						altPrefix="Photo"
					/>
				</Container>
			</AppShell.Main>

			{/* Footer */}
			<ClientSiteFooter />
		</ClientAppShell>
	);
}

export default JobDetails;
