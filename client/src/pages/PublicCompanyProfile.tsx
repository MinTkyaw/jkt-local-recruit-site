import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  AppShell,
  Anchor,
  Avatar,
  Badge,
  Box,
  Button,
  Container,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import PageLoader from "../components/PageLoader";
import ImageLightbox from "../components/ImageLightbox";
import {
  IconArrowBack,
  IconArrowLeft,
  IconInfoSquareRoundedFilled,
  IconMapPinSearch,
  IconMapPinFilled,
  IconMaximize,
  IconPhone,
  IconPhotoFilled,
} from "@tabler/icons-react";
import { sanitizeRichText, richTextToPlain } from "../utils/sanitizeRichText";
import { ClientAppShell } from "../components/ClientSiteHeader";
import ClientSiteFooter from "../components/ClientSiteFooter";

import { API_HOST } from "../config/api";

interface PublicLocation {
  id: number;
  title: string;
  displayAddress: string;
  postalCodes: string;
  country: string;
  latitude: number;
  longitude: number;
}

interface PublicCompany {
  id: number;
  name: string;
  logo: string | null;
  companyPhone: string | null;
  description: string;
  locations: PublicLocation[];
  images: string[];
}

export default function PublicCompanyProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = location.state as {
    fromJobDetails?: boolean;
    jobId?: string | number;
    fromCompaniesList?: boolean;
  } | null;

  // Each entry point gets its own shortcut back to where the user came from.
  // Direct links / other pages show none of them.
  const sourceJobId = navState?.fromJobDetails ? navState.jobId : undefined;
  const showBackToCompanies = navState?.fromCompaniesList === true;
  // "View public page" on admin Company Display opens this page in a new tab,
  // so a query flag is used instead of router state to detect that flow.
  const showAdminReturn = new URLSearchParams(location.search).get("from") === "company-display";

  const [company, setCompany] = useState<PublicCompany | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [logoLightboxOpen, setLogoLightboxOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setNotFound(false);
    setError(null);

    fetch(`${API_HOST}/api/company-display/public/${id}`)
      .then(async (res) => {
        if (res.status === 404) {
          if (isMounted) setNotFound(true);
          return;
        }
        if (!res.ok) throw new Error("Failed to load this company.");
        const data: PublicCompany = await res.json();
        if (isMounted) setCompany(data);
      })
      .catch((err) => {
        if (isMounted) setError(err instanceof Error ? err.message : "Something went wrong.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [id]);

  const backButton = showBackToCompanies ? (
    <Group justify="flex-end" mb="md">
      <Button
        className="btn-primary"
        radius="md"
        size="sm"
        leftSection={<IconArrowBack size={16} color="#FFFFFF" />}
        onClick={() => navigate("/companies")}
      >
        All companies
      </Button>
    </Group>
  ) : null;

  const backToJobButton = sourceJobId !== undefined ? (
    <Group justify="flex-end" mb="md">
      <Button
        className="btn-primary"
        radius="md"
        size="sm"
        leftSection={<IconArrowBack size={16} color="#FFFFFF" />}
        onClick={() => navigate(`/jobs/${sourceJobId}`)}
      >
        Back to Job Detail
      </Button>
    </Group>
  ) : null;

  const adminReturnButton = showAdminReturn ? (
    <Group justify="flex-end" mb="md">
      <Button
        className="btn-primary"
        radius="md"
        size="sm"
        leftSection={<IconArrowBack size={16} color="#FFFFFF" />}
        onClick={() => navigate("/admin/company-display")}
      >
        Return to Company Display
      </Button>
    </Group>
  ) : null;

  if (loading) {
    return <PageLoader fullScreen />;
  }

  let content;

  if (notFound || !company) {
    content = (
      <Stack align="center" py="xl" gap="sm">
        <Text c={error ? "red" : "dimmed"}>{error ?? "Company not found."}</Text>
        <Button color="green" onClick={() => navigate("/companies")}>
          Back to companies
        </Button>
      </Stack>
    );
  } else {
    const logo = company.logo
      ? company.logo.startsWith("http")
        ? company.logo
        : `${API_HOST}${company.logo}`
      : undefined;

    // The description is formatted text. It is cleaned before it is shown.
    const hasDescription = richTextToPlain(company.description).length > 0;
    const descriptionHtml = sanitizeRichText(company.description);
    const hasAnything =
      hasDescription || company.locations.length > 0 || company.images.length > 0;

    content = (
      <>
        {backToJobButton}
        {backButton}
        {adminReturnButton}

        {/* Header */}
        <Paper withBorder p="xl" radius="md" mb="lg" bg="white">
          <Group gap="lg" wrap="nowrap">
            <Box
              className={logo ? "gallery-photo-card" : undefined}
              onClick={() => logo && setLogoLightboxOpen(true)}
              style={{
                position: "relative",
                width: 96,
                height: 96,
                borderRadius: "var(--mantine-radius-md)",
                overflow: "hidden",
                border: "1px solid #E2E8F0",
                cursor: logo ? "pointer" : "default",
                flexShrink: 0,
              }}
            >
              <Avatar src={logo} alt={company.name} size={96} radius="md" color="green" style={{ width: "100%", height: "100%" }}>
                {company.name?.[0]?.toUpperCase() || "C"}
              </Avatar>
              {logo && (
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
                      width: 34,
                      height: 34,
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
            <Box>
              <Title order={2} style={{ color: "#16A34A" }}>
                {company.name}
              </Title>
              {company.companyPhone && (
                <Group gap={6} mt={6}>
                  <IconPhone size={16} color="#64748B" />
                  <Text size="sm" c="dimmed">
                    {company.companyPhone}
                  </Text>
                </Group>
              )}
            </Box>
          </Group>
        </Paper>

        {/* About */}
        {hasDescription && (
          <Paper withBorder p="xl" radius="md" mb="lg" bg="white">
            <Group gap={6} mb="md">
              <IconInfoSquareRoundedFilled size={22} color="#16A34A" />
              <Title order={4}>About the Company</Title>
            </Group>
            <style>{`
              .company-description { font-size: 0.875rem; color: #334155; line-height: 1.6; word-break: break-word; }
              .company-description ul, .company-description ol { margin: 0.25rem 0; padding-left: 1.5rem; }
              .company-description ul { list-style: disc; }
              .company-description ol { list-style: decimal; }
            `}</style>
            <div
              className="company-description"
              dangerouslySetInnerHTML={{ __html: descriptionHtml }}
            />
          </Paper>
        )}

        {/* Locations */}
        {company.locations.length > 0 && (
          <Paper withBorder p="xl" radius="md" mb="lg" bg="white">
            <Group gap={6} mb="md">
              <IconMapPinFilled size={22} color="#16A34A" />
              <Title order={4}>Locations</Title>
            </Group>
            <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md">
              {company.locations.map((loc, index) => {
                const hasPin = loc.latitude !== 0 && loc.longitude !== 0;
                return (
                  <Paper
                    key={loc.id}
                    withBorder
                    p="md"
                    radius="md"
                    bg="white"
                    className="location-branch-card"
                  >
                    <Stack gap="xs">
                      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
                        <Badge
                          size="md"
                          style={{
                            backgroundColor: "#16A34A",
                            color: "#FFFFFF",
                            maxWidth: "100%",
                            height: "auto",
                            whiteSpace: "normal",
                            textAlign: "left",
                            paddingBlock: 3,
                          }}
                        >
                          {loc.title || `Branch ${index + 1}`}
                        </Badge>
                        {hasPin && (
                          <Anchor
                            href={`https://www.google.com/maps?q=${loc.latitude},${loc.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            size="xs"
                            className="view-map-link"
                            style={{ flexShrink: 0, whiteSpace: "nowrap" }}
                          >
                            <IconMapPinSearch size={14} color="#16A34A" /> View Map
                          </Anchor>
                        )}
                      </Group>
                      {loc.country && (
                        <Badge
                          variant="outline"
                          size="md"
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
                      <Text size="sm" fw={500}>
                        {loc.displayAddress || "No address specified"}
                      </Text>
                      {loc.postalCodes && (
                        <Text size="xs" c="dimmed">
                          Postal Code: <span style={{ fontWeight: 600 }}>{loc.postalCodes}</span>
                        </Text>
                      )}
                    </Stack>
                  </Paper>
                );
              })}
            </SimpleGrid>
          </Paper>
        )}

        {/* Photos */}
        {company.images.length > 0 && (
          <Paper withBorder p="xl" radius="md" mb="lg" bg="white">
            <Group gap={6} mb="md">
              <IconPhotoFilled size={22} color="#16A34A" />
              <Title order={4}>Photos</Title>
            </Group>
            <SimpleGrid cols={{ base: 2, sm: 3 }} spacing="sm">
              {company.images.map((img, index) => (
                <Paper
                  key={img}
                  withBorder
                  radius="md"
                  h={{ base: 115, sm: 175 }}
                  className="gallery-photo-card"
                  style={{ position: "relative", cursor: "pointer", overflow: "hidden" }}
                  onClick={() => setLightboxIndex(index)}
                >
                  <img
                    src={`${API_HOST}${img}`}
                    alt={`${company.name} photo ${index + 1}`}
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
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
                </Paper>
              ))}
            </SimpleGrid>
          </Paper>
        )}

        {!hasAnything && (
          <Text c="dimmed" ta="center" py="xl">
            This company hasn't shared more details yet.
          </Text>
        )}

        <ImageLightbox
          images={logo ? [logo] : []}
          currentIndex={logoLightboxOpen ? 0 : null}
          onClose={() => setLogoLightboxOpen(false)}
          squareRatio
          altPrefix={company.name}
        />

        <ImageLightbox
          images={company.images.map((img) => `${API_HOST}${img}`)}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChangeIndex={setLightboxIndex}
          altPrefix={`${company.name} photo`}
        />
      </>
    );
  }

  return (
    <ClientAppShell padding="md">
      <AppShell.Main bg="gray.0">
        <Container size="lg" py="xl">
          {content}
        </Container>
      </AppShell.Main>
      <ClientSiteFooter />
    </ClientAppShell>
  );
}