import { API_HOST } from "../config/api";
import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Container,
  Paper,
  Title,
  Text,
  Button,
  Group,
  Box,
  Divider,
  Table,
  Badge,
  Checkbox,
  Modal,
  Stack,
  Alert,
  Select,
  TextInput,
  ActionIcon,
  Tooltip,
} from "@mantine/core";
import {
  IconArrowBack,
  IconFileCvFilled,
  IconFileZip,
  IconTrash,
  IconAlertCircle,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconLock,
  IconSearch,
  IconRefresh,
  IconCheck,
} from "@tabler/icons-react";
import AdminSiteHeader from "../components/AdminSiteHeader";
import DateFilterInput from "../components/DateFilterInput";
import { NotificationToast, useNotificationToast } from "../components/NotificationToast";
import {
  APPLICATION_ACTION_STATUSES,
  APPLICATION_STATUS_PENDING,
  APPLICATION_STATUSES,
  APPLICATION_STATUS_META,
  type ApplicationStatus,
} from "../../../shared/applicationStatus";

export interface Applicant {
  id: number;
  jobId: string;
  name: string;
  email: string;
  phone: string;
  birthDate?: string;
  status?: string;
  cvPath: string;
  appliedAt: string;
}

import { getPaginationRange } from "../utils/pagination";

const PAGE_SIZE_OPTIONS = ["5", "10", "20", "50", "100"];

export default function ApplicantsPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const [jobTitle, setJobTitle] = useState<string>("Loading...");
  const [isJobActive, setIsJobActive] = useState<boolean>(false);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // ── Filters state ─────────────────────────────────────
  const [filterSearch, setFilterSearch] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterBirthDate, setFilterBirthDate] = useState("");
  const [filterStatus, setFilterStatus] = useState<string | null>(null);

  // Selection & deletion state
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deleteModalOpened, setDeleteModalOpened] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [downloadingZip, setDownloadingZip] = useState<boolean>(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<number | null>(null);
  const { toast, progress, showToast, dismissToast } = useNotificationToast();

  // ── Pagination state ──────────────────────────────────
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState("10");
  const [goToInput, setGoToInput] = useState("");

  useEffect(() => {
    // Check authentication state
    const storedUser = sessionStorage.getItem("adminUser");
    if (!storedUser) {
      navigate("/login");
      return;
    }

    if (jobId) {
      fetch(`${API_HOST}/api/applications/job/${jobId}`)
        .then((res) => {
          if (!res.ok) throw new Error("Failed to load applicants.");
          return res.json();
        })
        .then((data) => {
          setJobTitle(data.jobTitle || `Job Post #${jobId}`);
          setIsJobActive(data.isActive ?? false);
          setApplicants(data.applicants || []);
        })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }
  }, [jobId, navigate]);

  // ── Filter logic ──────────────────────────────────────
  const filteredApplicants = useMemo(() => {
    return applicants.filter((app) => {
      // 1. Text search: name, email, phone (starts with query)
      if (filterSearch.trim()) {
        const query = filterSearch.toLowerCase().trim();
        const matchName =
          (app.name || "").toLowerCase().startsWith(query) ||
          (app.name || "").toLowerCase().split(/\s+/).some((w) => w.startsWith(query));
        const matchEmail = (app.email || "").toLowerCase().startsWith(query);
        const matchPhone = (app.phone || "").toLowerCase().startsWith(query);
        if (!matchName && !matchEmail && !matchPhone) {
          return false;
        }
      }

      // 2. Date Filter
      if (filterDate) {
        if (!app.appliedAt) return false;
        const appDate = new Date(app.appliedAt);
        if (isNaN(appDate.getTime())) return false;
        const year = appDate.getFullYear();
        const month = String(appDate.getMonth() + 1).padStart(2, "0");
        const day = String(appDate.getDate()).padStart(2, "0");
        const appDateFormatted = `${year}-${month}-${day}`;
        if (appDateFormatted !== filterDate) {
          return false;
        }
      }

      // 3. Birth Date Filter (applicants with no birth date are excluded)
      if (filterBirthDate) {
        if (!app.birthDate || app.birthDate.slice(0, 10) !== filterBirthDate) {
          return false;
        }
      }

      // 4. Application Status Filter
      if (filterStatus && filterStatus !== "all") {
        if ((app.status || "").toLowerCase() !== filterStatus.toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [applicants, filterSearch, filterDate, filterBirthDate, filterStatus]);

  const hasActiveFilters =
    Boolean(filterSearch.trim()) ||
    Boolean(filterDate) ||
    Boolean(filterBirthDate) ||
    Boolean(filterStatus && filterStatus !== "all");

  const handleResetFilters = () => {
    setFilterSearch("");
    setFilterDate("");
    setFilterBirthDate("");
    setFilterStatus(null);
    setPage(1);
  };

  const pageSizeNum = Number(pageSize);
  const totalPages = Math.max(1, Math.ceil(filteredApplicants.length / pageSizeNum));
  const paginatedApplicants = useMemo(() => {
    const start = (page - 1) * pageSizeNum;
    return filteredApplicants.slice(start, start + pageSizeNum);
  }, [filteredApplicants, page, pageSizeNum]);

  const pageNumbers = useMemo(() => getPaginationRange(page, totalPages), [page, totalPages]);

  useEffect(() => {
    setPage(1);
  }, [pageSize, filterSearch, filterDate, filterBirthDate, filterStatus]);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const handleGoToPage = () => {
    const target = Number(goToInput);
    if (!Number.isInteger(target) || target < 1 || target > totalPages) return;
    setPage(target);
    setGoToInput("");
  };

  const getCvFileName = (cvPath: string) => {
    if (!cvPath) return "N/A";
    const parts = cvPath.split("/");
    return parts[parts.length - 1] || cvPath;
  };

  const getCvUrl = (cvPath: string) => {
    if (!cvPath) return "#";
    if (cvPath.startsWith("http")) return cvPath;
    return `${API_HOST}${cvPath}`;
  };

  const allSelected =
    !isJobActive &&
    paginatedApplicants.length > 0 &&
    paginatedApplicants.every((a) => selectedIds.includes(a.id));

  const someSelected =
    !isJobActive &&
    paginatedApplicants.some((a) => selectedIds.includes(a.id)) &&
    !allSelected;

  const handleToggleSelectAll = () => {
    if (isJobActive) return;
    if (allSelected) {
      const paginatedIdSet = new Set(paginatedApplicants.map((a) => a.id));
      setSelectedIds((prev) => prev.filter((id) => !paginatedIdSet.has(id)));
    } else {
      const newIds = new Set([...selectedIds, ...paginatedApplicants.map((a) => a.id)]);
      setSelectedIds(Array.from(newIds));
    }
  };

  const handleToggleSelect = (id: number) => {
    if (isJobActive) return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmDelete = async () => {
    if (selectedIds.length === 0 || isJobActive) return;
    setDeleting(true);
    try {
      const res = await fetch(`${API_HOST}/api/applications`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: selectedIds }),
      });
      if (!res.ok) {
        throw new Error("Failed to delete applicant(s).");
      }
      setApplicants((prev) => prev.filter((app) => !selectedIds.includes(app.id)));
      setSelectedIds([]);
      setDeleteModalOpened(false);
    } catch (err: any) {
      console.error("Delete error:", err);
      alert(err.message || "An error occurred while deleting applicants.");
    } finally {
      setDeleting(false);
    }
  };

  const handleUpdateStatus = async (applicantId: number, status: ApplicationStatus) => {
    try {
      setUpdatingStatusId(applicantId);
      const res = await fetch(`${API_HOST}/api/applicants/${applicantId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        throw new Error("Failed to update applicant status.");
      }
      setApplicants((prev) =>
        prev.map((app) => (app.id === applicantId ? { ...app, status } : app))
      );
    } catch (err: any) {
      console.error("Status update error:", err);
      alert(err.message || "An error occurred while updating status.");
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDownloadAllCvs = async () => {
    try {
      setDownloadingZip(true);
      const res = await fetch(`${API_HOST}/api/applications/job/${jobId}/download-zip`);
      if (!res.ok) {
        throw new Error("Failed to download CV folder.");
      }
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="([^"]+)"/i);
      const fileName = match?.[1] || `CVs_job_${jobId}.zip`;

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      showToast({
        type: "success",
        title: "Download Complete",
        message: "All applicant CVs have been downloaded.",
      });
    } catch (err: any) {
      console.error("Download CVs error:", err);
      alert(err.message || "An error occurred while downloading CVs.");
    } finally {
      setDownloadingZip(false);
    }
  };

  const formatStatus = (status?: string) => {
    if (!status) return "N/A";
    return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  };

  return (
    <Box style={{ backgroundColor: "#F8FAFC", minHeight: "100vh" }}>
      <AdminSiteHeader />
      <NotificationToast toast={toast} progress={progress} onDismiss={dismissToast} />

      {/* Main Content Area */}
      <Container size="xl" py={32}>
        {/* Page Top Row: Title + Back to Dashboard Button */}
        <Group justify="space-between" align="center" mb={20} wrap="wrap">
          <Title order={2} fw={700} c="#1E293B">
            Job Applicants Management
          </Title>
          <Button
            className="btn-primary"
            size="sm"
            radius="md"
            leftSection={<IconArrowBack size={16} color="#FFFFFF" />}
            onClick={() => navigate("/dashboard")}
          >
            Back to Dashboard
          </Button>
        </Group>

        {/* Header Section */}
        <Group justify="space-between" align="center" mb={20} wrap="wrap">
          <Box>
            <Title order={3} fw={700} c="#1E293B">
              {jobTitle}
            </Title>
            <Group gap={8} mt={4} align="center">
              <Badge
                color={isJobActive ? "green" : "gray"}
                variant="light"
                size="md"
                radius="sm"
                leftSection={isJobActive ? <IconLock size={12} /> : undefined}
              >
                {isJobActive ? "Status: Active (Deletion Locked)" : "Status: Inactive (Deletion Unlocked)"}
              </Badge>
              <Text size="sm" c="dimmed">
                • {applicants.length} Total Applicant{applicants.length !== 1 ? "s" : ""}
              </Text>
            </Group>
          </Box>
        </Group>

        {isJobActive && (
          <Alert icon={<IconAlertCircle size={16} />} color="yellow" radius="md" mb={20}>
            This job post is currently <strong>Active</strong>. To delete applicant records, the job post must first be <strong>deactivated / set to Inactive</strong> on the Dashboard.
          </Alert>
        )}

        {/* Applicants Table Card */}
        <Paper withBorder radius="md" p="lg" bg="#FFFFFF">
          {/* Table header row: title left, Delete & Download All buttons right */}
          <Group justify="space-between" align="center" mb={16} wrap="wrap">
            <Text fw={700} size="lg" c="#1E293B">
              Applicants List
            </Text>
            <Group gap="xs">
              <Tooltip
                label={
                  isJobActive
                    ? "Cannot delete applicants while job is Active"
                    : selectedIds.length === 0
                    ? "Select applicants to delete"
                    : "Delete selected applicants"
                }
                withArrow
                position="top"
              >
                <span>
                  <Button
                    className="btn-delete-filled"
                    size="sm"
                    radius="md"
                    leftSection={<IconTrash size={16} />}
                    disabled={isJobActive || selectedIds.length === 0 || deleting || applicants.length === 0}
                    onClick={() => setDeleteModalOpened(true)}
                  >
                    Delete {selectedIds.length > 0 ? `(${selectedIds.length})` : ""}
                  </Button>
                </span>
              </Tooltip>

              <Button
                size="sm"
                radius="md"
                className="btn-primary"
                leftSection={<IconFileZip size={16} />}
                loading={downloadingZip}
                disabled={applicants.length === 0 || loading}
                onClick={handleDownloadAllCvs}
              >
                Download All CVs
              </Button>
            </Group>
          </Group>

          {/* Row 2: Action Guide (left) + Filter Bar Section (right) */}
          <Group justify="space-between" align="center" mb={16} gap="sm" wrap="wrap">
            <Group align="center" gap="md" wrap="wrap">
              <Text size="xs" c="#64748B" fw={600}>
                Action Guide:
              </Text>
              {APPLICATION_ACTION_STATUSES.map((statusOption) => {
                const meta = APPLICATION_STATUS_META[statusOption];
                return (
                  <Group key={statusOption} gap={6} align="center">
                    <Box
                      style={{
                        width: 16,
                        height: 16,
                        borderRadius: 4,
                        backgroundColor: meta.lightColor,
                        border: `1.5px solid ${meta.lightColor}`,
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <IconCheck size={11} color="#FFFFFF" stroke={2.8} />
                    </Box>
                    <Text size="xs" c="#334155" fw={500}>
                      {meta.label}
                    </Text>
                  </Group>
                );
              })}
            </Group>

            <Group gap={8} align="center" wrap="wrap" justify="flex-end" style={{ marginLeft: "auto" }}>
            {/* 1. Search Input: Name, Email, Phone */}
            <TextInput
              placeholder="Search name, email, phone..."
              value={filterSearch}
              onChange={(e) => setFilterSearch(e.target.value)}
              size="sm"
              radius="md"
              leftSection={<IconSearch size={14} color="#94A3B8" />}
              styles={{ input: { borderColor: "#CBD5E1", minWidth: 200 } }}
            />

            {/* 2. Applied Date Filter */}
            <DateFilterInput
              placeholder="Applied Date"
              value={filterDate}
              onChange={setFilterDate}
              minWidth={140}
              ariaLabel="Filter by applied date"
            />

            {/* 3. Birth Date Filter */}
            <DateFilterInput
              placeholder="Birth Date"
              value={filterBirthDate}
              onChange={setFilterBirthDate}
              minWidth={140}
              ariaLabel="Filter by birth date"
            />

            {/* 4. Application Status Dropdown */}
            <Select
              placeholder="Status"
              data={APPLICATION_STATUSES.map((s) => ({
                value: s,
                label: APPLICATION_STATUS_META[s].label,
              }))}
              value={filterStatus}
              onChange={setFilterStatus}
              clearable
              size="sm"
              radius="md"
              rightSection={<IconChevronDown size={14} />}
              styles={{ input: { borderColor: "#CBD5E1", minWidth: 110, width: 110 } }}
            />

            {/* 5. Reset Filters Button (Icon only, never disabled) */}
            <Tooltip label="Reset Filters" withArrow position="bottom">
              <ActionIcon
                variant="outline"
                color="orange"
                size={36}
                radius="md"
                onClick={handleResetFilters}
                aria-label="Reset Filters"
              >
                <IconRefresh size={16} />
              </ActionIcon>
            </Tooltip>
            </Group>
          </Group>

          <Divider mb={16} />

          {loading ? (
            <Text size="sm" c="dimmed" p="md">Loading applicants data...</Text>
          ) : error ? (
            <Text size="sm" c="red" p="md">
              {error}
            </Text>
          ) : (
            <Box
              className="table-x-scroll-box"
              style={{ overflowX: "auto", width: "100%" }}
            >
                <Table
                  withTableBorder
                  withColumnBorders
                  style={{
                    backgroundColor: "#FFFFFF",
                    minWidth: 1180,
                    borderCollapse: "separate",
                    borderSpacing: 0,
                  }}
                >
                  <Table.Thead style={{ backgroundColor: "#16A34A" }}>
                    <Table.Tr>
                      <Table.Th
                        style={{
                          width: 44,
                          minWidth: 44,
                          maxWidth: 44,
                          textAlign: "center",
                          padding: "12px 10px",
                          position: "sticky",
                          left: 0,
                          zIndex: 4,
                          backgroundColor: "#16A34A",
                        }}
                      >
                        <Tooltip
                          label={isJobActive ? "Cannot select while job is Active" : "Select all on this page"}
                          withArrow
                          position="top"
                        >
                          <div>
                            <Checkbox
                              checked={allSelected}
                              indeterminate={someSelected}
                              onChange={handleToggleSelectAll}
                              disabled={isJobActive || paginatedApplicants.length === 0}
                              color="green"
                              aria-label="Select all applicants on page"
                              styles={{
                                input: { cursor: isJobActive ? "not-allowed" : "pointer" },
                              }}
                            />
                          </div>
                        </Tooltip>
                      </Table.Th>
                      <Table.Th
                        style={{
                          color: "#FFFFFF",
                          fontWeight: 700,
                          padding: "12px 14px",
                          width: 50,
                          minWidth: 50,
                          maxWidth: 50,
                          textAlign: "center",
                          position: "sticky",
                          left: 44,
                          zIndex: 4,
                          backgroundColor: "#16A34A",
                        }}
                      >
                        #
                      </Table.Th>
                      <Table.Th
                        style={{
                          color: "#FFFFFF",
                          fontWeight: 700,
                          padding: "12px 14px",
                          minWidth: 200,
                          width: 200,
                          maxWidth: 200,
                          position: "sticky",
                          left: 94,
                          zIndex: 4,
                          backgroundColor: "#16A34A",
                          boxShadow: "2px 0 6px -2px rgba(15, 23, 42, 0.12)",
                        }}
                      >
                        Name
                      </Table.Th>
                    <Table.Th style={{ color: "#FFFFFF", fontWeight: 700, padding: "12px 14px", minWidth: 200, width: 220 }}>
                      Email
                    </Table.Th>
                    <Table.Th style={{ color: "#FFFFFF", fontWeight: 700, padding: "12px 14px", width: 135, minWidth: 130, maxWidth: 140, whiteSpace: "nowrap" }}>
                      Phone
                    </Table.Th>
                    <Table.Th style={{ color: "#FFFFFF", fontWeight: 700, padding: "12px 10px", textAlign: "center", width: 105, minWidth: 100, maxWidth: 110, whiteSpace: "nowrap" }}>
                      Birth Date
                    </Table.Th>
                    <Table.Th style={{ color: "#FFFFFF", fontWeight: 700, padding: "12px 14px", textAlign: "center", width: 100 }}>
                      Status
                    </Table.Th>
                    <Table.Th style={{ color: "#FFFFFF", fontWeight: 700, padding: "12px 10px", textAlign: "center", width: 105, minWidth: 100, maxWidth: 110, whiteSpace: "nowrap" }}>
                      Applied Date
                    </Table.Th>
                    <Table.Th style={{ color: "#FFFFFF", fontWeight: 700, padding: "12px 10px", textAlign: "center", width: 115, minWidth: 110, maxWidth: 120, whiteSpace: "nowrap" }}>
                      CV File
                    </Table.Th>
                    <Table.Th style={{ color: "#FFFFFF", fontWeight: 700, padding: "12px 8px", textAlign: "center", width: 110, minWidth: 105, maxWidth: 120, whiteSpace: "nowrap" }}>
                      Action
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {paginatedApplicants.length > 0 ? (
                    paginatedApplicants.map((app, idx) => (
                      <Table.Tr key={app.id}>
                        <Table.Td
                          style={{
                            textAlign: "center",
                            padding: "10px",
                            width: 44,
                            minWidth: 44,
                            maxWidth: 44,
                            position: "sticky",
                            left: 0,
                            zIndex: 2,
                            backgroundColor: "#FFFFFF",
                          }}
                        >
                          <Tooltip
                            label={isJobActive ? "Cannot select while job is Active" : "Select applicant"}
                            withArrow
                            position="top"
                          >
                            <div>
                              <Checkbox
                                checked={selectedIds.includes(app.id)}
                                onChange={() => handleToggleSelect(app.id)}
                                disabled={isJobActive}
                                color="green"
                                aria-label={`Select applicant ${app.name}`}
                                styles={{
                                  input: { cursor: isJobActive ? "not-allowed" : "pointer" },
                                }}
                              />
                            </div>
                          </Tooltip>
                        </Table.Td>
                        <Table.Td
                          style={{
                            textAlign: "center",
                            padding: "11px 14px",
                            color: "#374151",
                            fontWeight: 500,
                            width: 50,
                            minWidth: 50,
                            maxWidth: 50,
                            position: "sticky",
                            left: 44,
                            zIndex: 2,
                            backgroundColor: "#FFFFFF",
                          }}
                        >
                          {(page - 1) * pageSizeNum + idx + 1}
                        </Table.Td>
                        <Table.Td
                          style={{
                            padding: "11px 14px",
                            fontWeight: 600,
                            color: "#1E293B",
                            width: 200,
                            minWidth: 200,
                            maxWidth: 200,
                            position: "sticky",
                            left: 94,
                            zIndex: 2,
                            backgroundColor: "#FFFFFF",
                            boxShadow: "2px 0 6px -2px rgba(15, 23, 42, 0.08)",
                          }}
                        >
                          <Tooltip label={app.name} withArrow position="top">
                            <Text
                              size="sm"
                              fw={600}
                              c="#1E293B"
                              style={{
                                display: "inline-block",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                maxWidth: 180,
                                verticalAlign: "middle",
                              }}
                            >
                              {app.name}
                            </Text>
                          </Tooltip>
                        </Table.Td>
                        <Table.Td style={{ padding: "11px 14px", color: "#374151", minWidth: 200, maxWidth: 220 }}>
                          <Tooltip label={app.email} withArrow position="top">
                            <Text
                              size="sm"
                              c="#374151"
                              style={{
                                display: "inline-block",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                maxWidth: 200,
                                verticalAlign: "middle",
                              }}
                            >
                              {app.email}
                            </Text>
                          </Tooltip>
                        </Table.Td>
                        <Table.Td style={{ padding: "11px 14px", color: "#374151", width: 135, maxWidth: 140, whiteSpace: "nowrap" }}>
                          {app.phone}
                        </Table.Td>
                        <Table.Td style={{ padding: "11px 10px", textAlign: "center", color: "#374151", width: 105, maxWidth: 110, whiteSpace: "nowrap" }}>
                          {app.birthDate ? app.birthDate.slice(0, 10) : "N/A"}
                        </Table.Td>
                        <Table.Td style={{ padding: "11px 14px", textAlign: "center", color: "#374151" }}>
                          <Badge
                            variant="light"
                            color={
                              APPLICATION_STATUS_META[(app.status || "").toLowerCase() as ApplicationStatus]
                                ?.badgeColor ?? "gray"
                            }
                            radius="sm"
                            size="sm"
                          >
                            {formatStatus(app.status)}
                          </Badge>
                        </Table.Td>
                        <Table.Td style={{ padding: "11px 10px", textAlign: "center", color: "#374151", width: 105, maxWidth: 110, whiteSpace: "nowrap" }}>
                          {app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : "N/A"}
                        </Table.Td>
                        {/* CV File — Download button */}
                        <Table.Td style={{ padding: "11px 10px", textAlign: "center", width: 115, maxWidth: 120, whiteSpace: "nowrap" }}>
                          <Button
                            component="a"
                            href={getCvUrl(app.cvPath)}
                            target="_blank"
                            download={getCvFileName(app.cvPath)}
                            className="btn-primary"
                            size="xs"
                            radius="md"
                            px="xs"
                            leftSection={<IconFileCvFilled size={15} />}
                          >
                            Download
                          </Button>
                        </Table.Td>
                        <Table.Td style={{ padding: "11px 8px", textAlign: "center", width: 110, maxWidth: 120, whiteSpace: "nowrap" }}>
                          <Group gap={6} wrap="nowrap" justify="center">
                            {APPLICATION_ACTION_STATUSES.map((statusOption) => {
                              const meta = APPLICATION_STATUS_META[statusOption];
                              const currentStatus = (app.status || "").toLowerCase();
                              const isChecked = currentStatus === statusOption;
                              const isReviewLocked =
                                statusOption === "reviewed" &&
                                (currentStatus === "accepted" || currentStatus === "rejected");
                              const isDisabled = updatingStatusId === app.id || isReviewLocked;
                              return (
                                <Tooltip key={statusOption} label={meta.label} withArrow position="top">
                                  <Button
                                    variant="default"
                                    size="xs"
                                    radius="sm"
                                    className={`status-action-btn status-action-btn-${statusOption}`}
                                    data-active={isChecked ? "true" : undefined}
                                    disabled={isDisabled}
                                    onClick={() => {
                                      if (!isChecked) {
                                        handleUpdateStatus(app.id, statusOption);
                                      }
                                    }}
                                    aria-label={`${meta.label} for ${app.name}`}
                                    styles={{
                                      root: {
                                        width: 24,
                                        minWidth: 24,
                                        height: 24,
                                        minHeight: 24,
                                        padding: 0,
                                        backgroundColor: isDisabled
                                          ? "#F1F5F9"
                                          : isChecked
                                          ? meta.lightColor
                                          : meta.lightBg,
                                        border: isDisabled
                                          ? "1.5px solid #CBD5E1"
                                          : `1.5px solid ${meta.lightColor}`,
                                        opacity: isDisabled ? 0.6 : isChecked ? 1 : 0.85,
                                        cursor: isDisabled ? "not-allowed" : "pointer",
                                      },
                                    }}
                                  >
                                    {isChecked ? (
                                      <IconCheck size={13} color="#FFFFFF" stroke={2.8} />
                                    ) : null}
                                  </Button>
                                </Tooltip>
                              );
                            })}
                          </Group>
                        </Table.Td>
                      </Table.Tr>
                    ))
                  ) : (
                    <Table.Tr>
                      <Table.Td colSpan={10} style={{ textAlign: "center", padding: "20px", color: "#94A3B8" }}>
                        No applicants found.
                      </Table.Td>
                    </Table.Tr>
                  )}
                </Table.Tbody>
              </Table>
            </Box>
          )}

          {/* ── Pagination Controls ────── */}
          {filteredApplicants.length > 0 && (
            <Group justify="center" align="center" gap={32} mt={20} wrap="wrap">
              <Group gap={4} align="center">
                <ActionIcon
                  variant="outline"
                  className="pagination-arrow-btn"
                  size={36}
                  radius="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <IconChevronLeft size={18} />
                </ActionIcon>

                {pageNumbers.map((item, i) =>
                  item === "ellipsis" ? (
                    <Text key={`ellipsis-${i}`} size="sm" c="#1E293B" px={4}>
                      ...
                    </Text>
                  ) : (
                    <ActionIcon
                      key={item}
                      variant={page === item ? "filled" : "outline"}
                      color="green"
                      className={page === item ? undefined : "pagination-number-btn"}
                      size={36}
                      radius="sm"
                      onClick={() => setPage(item)}
                      aria-label={`Page ${item}`}
                      style={
                        page === item
                          ? { backgroundColor: "#16A34A", color: "#FFFFFF", borderRadius: 4 }
                          : undefined
                      }
                    >
                      {item}
                    </ActionIcon>
                  )
                )}

                <ActionIcon
                  variant="outline"
                  className="pagination-arrow-btn"
                  size={36}
                  radius="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                >
                  <IconChevronRight size={18} />
                </ActionIcon>
              </Group>

              <Group gap={8} align="center">
                <Text size="sm" c="#1E293B" fw={500}>
                  Page Items :
                </Text>
                <Select
                  data={PAGE_SIZE_OPTIONS}
                  value={pageSize}
                  onChange={(val) => val && setPageSize(val)}
                  size="sm"
                  radius="sm"
                  w={72}
                  rightSection={<IconChevronDown size={14} />}
                  styles={{
                    input: {
                      borderColor: "#CBD5E1",
                      backgroundColor: "#FFFFFF",
                      color: "#1E293B",
                      fontWeight: 600,
                      borderRadius: 4,
                    },
                  }}
                />
              </Group>

              <Group gap={8} align="center">
                <Text size="sm" c="#1E293B" fw={500}>
                  Go to :
                </Text>
                <TextInput
                  placeholder="e.g. 1"
                  value={goToInput}
                  onChange={(e) => setGoToInput(e.target.value.replace(/\D/g, ""))}
                  onKeyDown={(e) => e.key === "Enter" && handleGoToPage()}
                  size="sm"
                  radius="sm"
                  w={90}
                  styles={{
                    input: {
                      borderColor: "#CBD5E1",
                      backgroundColor: "#FFFFFF",
                      color: "#1E293B",
                      borderRadius: 4,
                    },
                  }}
                />
                <Button
                  size="sm"
                  radius="sm"
                  color="green"
                  variant="filled"
                  onClick={handleGoToPage}
                  disabled={!goToInput || Number(goToInput) < 1 || Number(goToInput) > totalPages}
                  style={{ borderRadius: 4 }}
                >
                  Go
                </Button>
              </Group>
            </Group>
          )}
        </Paper>
      </Container>

      {/* Delete Confirmation Modal */}
      <Modal
        opened={deleteModalOpened}
        onClose={() => setDeleteModalOpened(false)}
        title={<Text fw={700} size="md">Delete Applicants Data</Text>}
        centered
        radius="md"
        size="sm"
      >
        <Stack gap="md">
          <Alert icon={<IconAlertCircle size={16} />} color="red" radius="md">
            Are you sure you want to delete <strong>{selectedIds.length}</strong> selected applicant
            {selectedIds.length > 1 ? "s" : ""}? This action cannot be undone.
          </Alert>
          <Group justify="flex-end">
            <Button className="btn-modal-cancel" radius="md" onClick={() => setDeleteModalOpened(false)}>
              Cancel
            </Button>
            <Button className="btn-delete-filled" radius="md" loading={deleting} onClick={handleConfirmDelete}>
              Delete
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Box>
  );
}
