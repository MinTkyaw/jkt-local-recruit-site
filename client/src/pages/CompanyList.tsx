import { useEffect, useMemo, useState } from "react";
import { useMediaQuery } from "@mantine/hooks";
import { useNavigate } from "react-router-dom";
import {
  ActionIcon,
  Anchor,
  AppShell,
  Avatar,
  Badge,
  Box,
  Button,
  Container,
  Group,
  Loader,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Title,
  UnstyledButton,
} from "@mantine/core";
import PageLoader from "../components/PageLoader";
import { IconChevronRight, IconLayoutGrid, IconList, IconSearch } from "@tabler/icons-react";
import { ClientAppShell } from "../components/ClientSiteHeader";
import ClientSiteFooter from "../components/ClientSiteFooter";
import AppPagination from "../components/AppPagination";
import classes from "./CompanyList.module.css";

import { API_HOST } from "../config/api";

const PAGE_SIZE = 12;

interface CompanyListItem {
  id: number;
  name: string;
  logo: string | null;
}

// Only the field we need from the public jobs list
interface JobListEntry {
  company: string | null;
}

function logoUrl(logo: string | null): string | undefined {
  if (!logo) return undefined;
  return logo.startsWith("http") ? logo : `${API_HOST}${logo}`;
}

// Company names are matched without spaces at the ends and without capital letters
function companyKey(name: string | null | undefined): string {
  return (name ?? "").trim().toLowerCase();
}

// "3 open jobs" badge, or a muted text when the company has none
// function JobCountBadge({ count }: { count: number }) {
//   if (count === 0) {
//     return (
//       <Text size="xs" c="dimmed">
//         No open jobs
//       </Text>
//     );
//   }
//   return (
//     <Badge variant="light" color="green" size="md" radius="xl">
//       {count} open {count === 1 ? "job" : "jobs"}
//     </Badge>
//   );
// }

export default function CompanyList() {
  const navigate = useNavigate();

  const [companies, setCompanies] = useState<CompanyListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  // Open jobs per company name. null = not loaded yet (or the request failed).
  const [jobCounts, setJobCounts] = useState<Record<string, number> | null>(null);

  // ── Pagination & view mode state ──────────────────────
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const isMobile = useMediaQuery("(max-width: 576px)");
  const effectiveViewMode = isMobile ? "list" : viewMode;

  useEffect(() => {
    let isMounted = true;
    fetch(`${API_HOST}/api/company-display/public`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load companies.");
        const data: CompanyListItem[] = await res.json();
        if (isMounted) setCompanies(Array.isArray(data) ? data : []);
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
  }, []);

  // Count the open jobs of each company from the public jobs list
  // (the same jobs applicants can see). The count is optional: if this request
  // fails, the cards simply show no count.
  useEffect(() => {
    let isMounted = true;
    fetch(`${API_HOST}/api/jobs`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load jobs.");
        const jobs: JobListEntry[] = await res.json();
        const counts: Record<string, number> = {};
        for (const job of Array.isArray(jobs) ? jobs : []) {
          const key = companyKey(job.company);
          if (key) counts[key] = (counts[key] ?? 0) + 1;
        }
        if (isMounted) setJobCounts(counts);
      })
      .catch(() => {
        // keep jobCounts as null
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term ? companies.filter((c) => c.name.toLowerCase().includes(term)) : companies;
  }, [companies, search]);

  // ── Pagination numbers ────────────────────────────────
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  // If the list gets shorter (for example after a search), never stay past the last page
  const currentPage = Math.min(page, totalPages);

  const pagedCompanies = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage]
  );

  // Back to the top of the list when the page changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [currentPage]);

  if (loading) {
    return <PageLoader fullScreen />;
  }

  return (
    <ClientAppShell padding="md">

      <AppShell.Main bg="gray.0">
        <Container size="lg" py="xl">
          <Group justify="space-between" align="flex-end" mb="lg" wrap="wrap">
            <Stack gap={2}>
              <Title order={2}>Companies</Title>
              <Text size="sm" c="dimmed">
                Click a company to see its profile.
              </Text>
            </Stack>
            <Group gap="xs" align="center" style={{ marginLeft: "auto" }}>
              <TextInput
                placeholder="Search companies"
                value={search}
                onChange={(e) => {
                  setSearch(e.currentTarget.value);
                  setPage(1);
                }}
                leftSection={<IconSearch size={14} color="#94A3B8" />}
                radius="md"
                styles={{ root: { width: 240 } }}
              />

              {!isMobile && (
                <Group
                  gap={4}
                  p={3}
                  style={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: 8,
                  }}
                >
                  <ActionIcon
                    variant={viewMode === "grid" ? "filled" : "subtle"}
                    color="green"
                    size={30}
                    radius="sm"
                    aria-label="Grid view"
                    onClick={() => setViewMode("grid")}
                    style={
                      viewMode === "grid"
                        ? { backgroundColor: "#16A34A", color: "#FFFFFF" }
                        : { color: "#64748B" }
                    }
                  >
                    <IconLayoutGrid size={16} />
                  </ActionIcon>
                  <ActionIcon
                    variant={viewMode === "list" ? "filled" : "subtle"}
                    color="green"
                    size={30}
                    radius="sm"
                    aria-label="List view"
                    onClick={() => setViewMode("list")}
                    style={
                      viewMode === "list"
                        ? { backgroundColor: "#16A34A", color: "#FFFFFF" }
                        : { color: "#64748B" }
                    }
                  >
                    <IconList size={16} />
                  </ActionIcon>
                </Group>
              )}
            </Group>
          </Group>

          {error ? (
            <Text c="red" ta="center" py="xl">
              {error}
            </Text>
          ) : filtered.length === 0 ? (
            <Text c="dimmed" ta="center" py="xl">
              {companies.length === 0 ? "No companies yet." : "No companies match your search."}
            </Text>
          ) : (
            <>
              {effectiveViewMode === "grid" ? (
                <SimpleGrid cols={{ base: 2, sm: 3, md: 3 }} spacing="md">
                  {pagedCompanies.map((c) => (
                    <Paper
                      key={c.id}
                      withBorder
                      radius="md"
                      p="md"
                      bg="white"
                      shadow="xs"
                      style={{
                        height: "100%",
                        transition: "all 150ms ease",
                        borderColor: "var(--mantine-color-gray-3)",
                      }}
                    >
                      <Group wrap="nowrap" align="center" gap="md">
                        <Avatar
                          src={logoUrl(c.logo)}
                          alt={c.name}
                          size={56}
                          radius="md"
                          color="green"
                          variant="light"
                          style={{ flexShrink: 0, border: "1px solid var(--mantine-color-gray-2)" }}
                        >
                          {c.name?.[0]?.toUpperCase() || "C"}
                        </Avatar>

                        <Stack gap={4} style={{ overflow: "hidden", alignItems: "flex-start" }}>
                          <Text fw={600} size="sm" c="gray.9" truncate="end" style={{ maxWidth: "100%" }}>
                            {c.name}
                          </Text>
                          <Anchor
                            component="button"
                            type="button"
                            size="xs"
                            fw={600}
                            c="#16A34A"
                            className={classes.exploreLink}
                            onClick={() =>
                              navigate(`/companies/${c.id}`, { state: { fromCompaniesList: true } })
                            }
                          >
                            <span>Explore details</span>
                            <span className={classes.exploreChevrons} aria-hidden="true">
                              <IconChevronRight size={14} stroke={2.3} className={`${classes.exploreChevron} ${classes.exploreChevron1}`} />
                              <IconChevronRight size={14} stroke={2.3} className={`${classes.exploreChevron} ${classes.exploreChevron2}`} />
                              <IconChevronRight size={14} stroke={2.3} className={`${classes.exploreChevron} ${classes.exploreChevron3}`} />
                            </span>
                          </Anchor>
                        </Stack>
                      </Group>
                    </Paper>
                  ))}
                </SimpleGrid>
              ) : (
                <Stack gap={0}>
                  {pagedCompanies.map((c) => {
                    const openCount = jobCounts?.[companyKey(c.name)];
                    return (
                      <Box
                        key={c.id}
                        style={{
                          width: "100%",
                          borderBottom: "1px solid #E2E8F0",
                          padding: "14px 8px",
                        }}
                      >
                        <Group
                          justify="space-between"
                          align={isMobile ? "stretch" : "center"}
                          wrap={isMobile ? "wrap" : "nowrap"}
                          gap={isMobile ? "xs" : "md"}
                          style={isMobile ? { flexDirection: "column" } : undefined}
                        >
                          <Group wrap="nowrap" align="center" gap="md" style={{ minWidth: 0, flex: 1 }}>
                            <Avatar
                              src={logoUrl(c.logo)}
                              alt={c.name}
                              size={48}
                              radius="md"
                              color="green"
                              variant="light"
                              style={{ flexShrink: 0, border: "1px solid var(--mantine-color-gray-2)" }}
                            >
                              {c.name?.[0]?.toUpperCase() || "C"}
                            </Avatar>

                            <Stack gap={2} style={{ minWidth: 0, flex: 1 }}>
                              <Text fw={600} size="md" c="#1E293B" truncate={isMobile ? undefined : "end"}>
                                {c.name}
                              </Text>
                              {openCount !== undefined && (
                                <Text size="xs" c="#64748B">
                                  {openCount} open {openCount === 1 ? "job" : "jobs"}
                                </Text>
                              )}
                            </Stack>
                          </Group>

                          <Anchor
                            component="button"
                            type="button"
                            size="sm"
                            fw={600}
                            c="#16A34A"
                            className={classes.exploreLink}
                            style={{
                              flexShrink: 0,
                              alignSelf: isMobile ? "flex-end" : undefined,
                              order: isMobile ? -1 : undefined,
                            }}
                            onClick={() =>
                              navigate(`/companies/${c.id}`, { state: { fromCompaniesList: true } })
                            }
                          >
                            <span>Explore details</span>
                            <span className={classes.exploreChevrons} aria-hidden="true">
                              <IconChevronRight size={15} stroke={2.3} className={`${classes.exploreChevron} ${classes.exploreChevron1}`} />
                              <IconChevronRight size={15} stroke={2.3} className={`${classes.exploreChevron} ${classes.exploreChevron2}`} />
                              <IconChevronRight size={15} stroke={2.3} className={`${classes.exploreChevron} ${classes.exploreChevron3}`} />
                            </span>
                          </Anchor>
                        </Group>
                      </Box>
                    );
                  })}
                </Stack>
              )}

              {/* ── Pagination ─────────────────────────────── */}
              {totalPages > 1 && (
                <AppPagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </Container>
      </AppShell.Main>

      <ClientSiteFooter />
    </ClientAppShell>
  );
}