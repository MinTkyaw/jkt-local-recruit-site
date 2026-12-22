import { API_HOST } from "../config/api";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  Box,
  Container,
  Group,
  Text,
  Title,
  Button,
  Avatar,
  SimpleGrid,
  Paper,
  Loader,
  Stack,
  Badge,
  Anchor,
  Divider,
} from "@mantine/core";
import PageLoader from "../components/PageLoader";
import ImageLightbox from "../components/ImageLightbox";
import {
  IconMapPinFilled,
  IconMapPinSearch,
  IconPhotoFilled,
  IconInfoSquareRoundedFilled,
  IconBuilding,
  IconPhone,
  IconEdit,
  IconPlus,
  IconMaximize,
} from "@tabler/icons-react";
import { useRequireAdmin, isChiefAdminUser } from "../utils/adminCheck";
import { sanitizeRichText, richTextToPlain } from "../utils/sanitizeRichText";
import AdminSiteHeader from "../components/AdminSiteHeader";
import AdminTabs from "../components/AdminTabs";
import CompanyEditModal from "../components/companyEditModal";
import { useDisclosure } from "@mantine/hooks";

interface LocationRow {
  id: number;
  companyId: number;
  title: string;
  displayAddress: string;
  address?: string;
  postalCodes: string;
  country: string;
  latitude: number;
  longitude: number;
  createdAt: string;
  updatedAt: string;
}

interface CompanyDetail {
  id: number;
  name: string;
  prefix: string;
  logo?: string;
  companyPhone: string;
  description?: string;
  images: string[];
  locations: LocationRow[];
}

const MAX_VISIBLE_IMAGES = 6;

export default function CompanyProfile() {
  const navigate = useNavigate();
  const admin = useRequireAdmin();
  const isChief = isChiefAdminUser(admin);

  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [logoLightboxOpen, setLogoLightboxOpen] = useState(false);
  const [editOpened, { open: openEdit, close: closeEdit }] = useDisclosure(false);

  useEffect(() => {
    if (!admin) return;

    if (!isChiefAdminUser(admin)) {
      navigate("/dashboard");
      return;
    }

    if (!admin.companyId || admin.companyId <= 0) {
      navigate("/admin/company/new");
      return;
    }

    const companyId = admin.companyId;

    let isMounted = true;
    const fetchCompany = async () => {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch(`${API_HOST}/api/companies/${companyId}`);
        if (!res.ok) throw new Error("Failed to load company profile.");

        const data = await res.json();
        if (!isMounted) return;
        setCompany({
          ...data,
          images: Array.isArray(data.images) ? data.images : [],
          locations: Array.isArray(data.locations) ? data.locations : [],
        });
      } catch (err) {
        if (!isMounted) return;
        setError(err instanceof Error ? err.message : "Something went wrong.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchCompany();
    return () => {
      isMounted = false;
    };
  }, [admin?.id, admin?.username, navigate]);

  if (loading || !admin) {
    return (
      <Box style={{ backgroundColor: "#F8FAFC", minHeight: "100vh" }}>
        <AdminSiteHeader />
        <Container size="xl" py={32}>
          <Title order={2} fw={700} c="#1E293B" mb={16}>
            {isChief ? "Chief Admin Dashboard" : "Admin Dashboard"}
          </Title>
          {isChief && <AdminTabs />}
          <PageLoader />
        </Container>
      </Box>
    );
  }

  if (error || !company) {
    return (
      <Box style={{ backgroundColor: "#F8FAFC", minHeight: "100vh" }}>
        <AdminSiteHeader />
        <Container size="xl" py={32}>
          <Title order={2} fw={700} c="#1E293B" mb={16}>
            {isChief ? "Chief Admin Dashboard" : "Admin Dashboard"}
          </Title>
          {isChief && <AdminTabs />}
          <Text c="red" ta="center" py="xl">
            {error || "Company not found."}
          </Text>
        </Container>
      </Box>
    );
  }

  const logoUrl = company.logo
    ? company.logo.startsWith("http")
      ? company.logo
      : `${API_HOST}${company.logo}`
    : null;

  const images = company.images || [];
  const locations = company.locations || [];
  const visibleImages = images.slice(0, MAX_VISIBLE_IMAGES);
  const overflowCount = images.length - MAX_VISIBLE_IMAGES;

  const descriptionHtml = sanitizeRichText(company.description);
  const hasDescription = richTextToPlain(company.description).length > 0;

  return (
    <Box style={{ backgroundColor: "#F8FAFC", minHeight: "100vh" }}>
      <AdminSiteHeader />

      <style>{`
        .company-description { font-size: 0.925rem; color: #334155; line-height: 1.7; word-break: break-word; }
        .company-description ul, .company-description ol { margin: 0.5rem 0; padding-left: 1.5rem; }
        .company-description ul { list-style: disc; }
        .company-description ol { list-style: decimal; }
        .profile-card { transition: all 150ms ease; }
        .profile-card:hover { border-color: #CBD5E1; box-shadow: 0 4px 12px rgba(0,0,0,0.03); }
      `}</style>

      <Container size="xl" py={32}>
        <Title order={2} fw={700} c="#1E293B" mb={16}>
          {isChief ? "Chief Admin Dashboard" : "Admin Dashboard"}
        </Title>
        {isChief && <AdminTabs />}

        {/* ── Company Header Hero Card ────────────────────────────── */}
        <Paper 
          withBorder 
          p="xl" 
          radius="lg" 
          mb="xl" 
          bg="white" 
          shadow="xs"
          style={{ borderTop: "4px solid #16A34A" }}
        >
          <Group justify="space-between" align="center" wrap="wrap" gap="md">
            <Group gap="lg" align="center">
              <Box
                className={logoUrl ? "gallery-photo-card" : undefined}
                onClick={() => logoUrl && setLogoLightboxOpen(true)}
                style={{
                  position: "relative",
                  width: 80,
                  height: 80,
                  borderRadius: "var(--mantine-radius-md)",
                  overflow: "hidden",
                  border: "1px solid #E2E8F0",
                  boxShadow: "0 2px 4px rgba(0,0,0,0.04)",
                  cursor: logoUrl ? "pointer" : "default",
                }}
              >
                <Avatar
                  src={logoUrl}
                  alt={company.name}
                  size={80}
                  radius="md"
                  color="green"
                  variant="light"
                  style={{ width: "100%", height: "100%" }}
                >
                  {company.name?.[0]?.toUpperCase() || "C"}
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
              <Stack gap={4}>
                <Group gap="xs">
                  <Title order={2} c="#0F172A" fw={800}>
                    {company.name}
                  </Title>
{/*                  <Badge variant="light" color="green" size="sm" radius="sm">
                    Verified Company
                  </Badge>*/}
                </Group>
                <Group gap="md" c="dimmed" mt={2}>
                  <Group gap={6}>
                    <IconPhone size={15} color="#64748B" />
                    <Text size="sm">{company.companyPhone || "No phone specified"}</Text>
                  </Group>
{/*                  <Text size="sm" c="gray.3">•</Text>
                  <Group gap={6}>
                    <IconBuilding size={15} color="#64748B" />
                    <Text size="sm">Prefix: <span style={{ fontWeight: 600, color: "#334155" }}>{company.prefix || "N/A"}</span></Text>
                  </Group>*/}
                </Group>
              </Stack>
            </Group>

            {isChief && (
              <Button
                className="btn-primary"
                radius="md"
                onClick={openEdit}
              >
                Edit Company Info
              </Button>
            )}
          </Group>
        </Paper>

        {/* ── About the Company Section ───────────────────────────── */}
        <Paper withBorder p="xl" radius="lg" mb="xl" bg="white" shadow="xs" className="profile-card">
          <Group justify="space-between" align="center" mb="md">
            <Group gap={6} align="center">
              <IconInfoSquareRoundedFilled size={22} color="#16A34A" />
              <Title order={4} c="#1E293B" fw={700}>
                About the Company
              </Title>
            </Group>
          </Group>

          <Divider mb="md" color="gray.1" />

          {hasDescription ? (
            <div
              className="company-description"
              dangerouslySetInnerHTML={{ __html: descriptionHtml }}
            />
          ) : (
            <Text size="sm" c="dimmed" fs="italic">
              No company description provided yet. Click edit to add details about your company.
            </Text>
          )}
        </Paper>

        {/* ── Branch Locations Section ────────────────────────────── */}
        <Paper withBorder p="xl" radius="lg" mb="xl" bg="white" shadow="xs" className="profile-card">
          <Group justify="space-between" align="center" mb="md">
            <Group gap={6} align="center">
              <IconMapPinFilled size={22} color="#16A34A" />
              <Title order={4} c="#1E293B" fw={700}>
                Branch Locations
              </Title>
              <Badge size="sm" variant="light" color="green" radius="xl">
                {locations.length} {locations.length === 1 ? "Branch" : "Branches"}
              </Badge>
            </Group>
          </Group>

          <Divider mb="md" color="gray.1" />

          {locations.length === 0 ? (
            <Stack align="center" py="lg" gap="xs">
              <Text size="sm" c="dimmed">
                No branch locations registered yet.
              </Text>
              {isChief && (
                <Button variant="light" color="green" size="xs" radius="md" onClick={openEdit} leftSection={<IconPlus size={14} />}>
                  Add Branch Location
                </Button>
              )}
            </Stack>
          ) : (
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {locations.map((loc: LocationRow, index: number) => (
                <Paper
                  key={`branch-${loc.id || index}-${index}`}
                  withBorder
                  p="md"
                  radius="md"
                  bg="white"
                  className="location-branch-card"
                >
                  <Stack gap="xs">
                    <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                      <Text fw={700} size="sm" c="#0F172A" style={{ minWidth: 0 }}>
                        {loc.title || `Branch ${index + 1}`}
                      </Text>
                      {Number(loc.latitude) !== 0 && Number(loc.longitude) !== 0 && (
                        <Anchor
                          href={`https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          size="xs"
                          className="view-map-link"
                          style={{ flexShrink: 0, whiteSpace: "nowrap" }}
                        >
                          <IconMapPinSearch size={14} /> View Map
                        </Anchor>
                      )}
                    </Group>

                    {loc.country && (
                      <Badge
                        variant="outline"
                        size="xs"
                        style={{
                          alignSelf: "flex-start",
                          backgroundColor: "#f1f5f9",
                          color: "#334155",
                          border: "1px solid #e2e8f0",
                        }}
                      >
                        {loc.country}
                      </Badge>
                    )}

                    <Text size="sm" c="dark.6">
                      {loc.displayAddress || loc.address || "No address specified"}
                    </Text>

                    <Group gap="xs" mt={2} wrap="wrap">
                      {loc.postalCodes && (
                        <Text size="xs" c="dimmed">
                          Postal Code: <span style={{ fontWeight: 600, color: "#475569" }}>{loc.postalCodes}</span>
                        </Text>
                      )}
                      {Number(loc.latitude) !== 0 && Number(loc.longitude) !== 0 && (
                        <>
                          {loc.postalCodes && <Text size="xs" c="dimmed">•</Text>}
                          <Text size="xs" c="dimmed">
                            GPS: {Number(loc.latitude).toFixed(4)}, {Number(loc.longitude).toFixed(4)}
                          </Text>
                        </>
                      )}
                    </Group>
                  </Stack>
                </Paper>
              ))}
            </SimpleGrid>
          )}
        </Paper>

        {/* ── Company Images Section ──────────────────────────────── */}
        <Paper withBorder p="xl" radius="lg" mb="xl" bg="white" shadow="xs" className="profile-card">
          <Group justify="space-between" align="center" mb="md">
            <Group gap={6} align="center">
              <IconPhotoFilled size={22} color="#16A34A" />
              <Title order={4} c="#1E293B" fw={700}>
                Company Gallery
              </Title>
              <Badge size="sm" variant="light" color="green" radius="xl">
                {images.length} {images.length === 1 ? "Photo" : "Photos"}
              </Badge>
            </Group>
          </Group>

          <Divider mb="md" color="gray.1" />

          {images.length === 0 ? (
            <Text size="sm" c="dimmed" py="sm">No gallery photos uploaded yet.</Text>
          ) : (
            <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }} spacing="md">
              {visibleImages.map((img: string, index: number) => {
                const isLastTile = index === visibleImages.length - 1;
                const showOverflow = isLastTile && overflowCount > 0;
                return (
                  <Paper
                    key={img}
                    withBorder
                    radius="md"
                    h={{ base: 115, sm: 160 }}
                    className={!showOverflow ? "gallery-photo-card" : undefined}
                    style={{ 
                      position: "relative", 
                      cursor: "pointer", 
                      overflow: "hidden", 
                      borderColor: "#E2E8F0",
                      transition: "transform 150ms ease" 
                    }}
                    onClick={() => setLightboxIndex(index)}
                  >
                    <img
                      src={`${API_HOST}${img}`}
                      alt={`Company photo ${index + 1}`}
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                    {!showOverflow && (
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
                    {showOverflow && (
                      <Box
                        style={{
                          position: "absolute",
                          inset: 0,
                          backgroundColor: "rgba(15, 23, 42, 0.65)",
                          backdropFilter: "blur(2px)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "white",
                          fontWeight: 700,
                          fontSize: 18,
                        }}
                      >
                        +{overflowCount} more
                      </Box>
                    )}
                  </Paper>
                );
              })}
            </SimpleGrid>
          )}
        </Paper>

        <ImageLightbox
          images={logoUrl ? [logoUrl] : []}
          currentIndex={logoLightboxOpen ? 0 : null}
          onClose={() => setLogoLightboxOpen(false)}
          squareRatio
          altPrefix={company.name}
        />

        <ImageLightbox
          images={images.map((img) => `${API_HOST}${img}`)}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={setLightboxIndex}
          altPrefix="Company photo"
        />

        {isChief && (
          <CompanyEditModal
            opened={editOpened}
            onClose={closeEdit}
            company={company}
            onSaved={(updated: CompanyDetail) =>
              setCompany({
                ...updated,
                images: Array.isArray(updated.images) ? updated.images : [],
                locations: Array.isArray(updated.locations) ? updated.locations : [],
              })
            }
          />
        )}
      </Container>
    </Box>
  );
}