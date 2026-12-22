import { Anchor, Avatar, Badge, Box, Button, Card, Group, Stack, Text, Title } from "@mantine/core";
import { IconCalendar, IconCash, IconChevronRight, IconMapPin, IconWorld } from "@tabler/icons-react";
import type { JobListItem } from "../types/job";
import classes from "./JobCard.module.css";

interface JobCardProps {
  job: JobListItem;
  id?: string;
  highlighted?: boolean;
  actionLabel?: string;
  footerVariant?: "button" | "link";
  onCardClick: () => void;
  onActionClick?: () => void;
}

function cleanLocation(location?: string | null, company?: string | null): string {
  if (!location) return "N/A";
  let result = location.replace(/^Branch \d+,\s*/i, "");
  if (company && result.toLowerCase().startsWith(`${company.toLowerCase()}, `)) {
    result = result.slice(company.length + 2);
  }
  return result;
}

function formatWindowDate(dateValue?: string | null): string {
  if (!dateValue) return "";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return String(dateValue);
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatCompanyName(company?: string | null): string {
  if (!company) return "Company Name";
  return company
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export default function JobCard({
  job,
  id,
  highlighted = false,
  actionLabel = "View Details",
  footerVariant = "button",
  onCardClick,
  onActionClick,
}: JobCardProps) {
  const currency = job.currency || "MMK";
  const salaryLabel =
    job.salaryType && job.salaryType !== "Negotiable"
      ? `${job.salaryType} Salary`
      : "Salary";

  const salaryText =
    job.salaryType === "Negotiable"
      ? "Negotiable"
      : `${job.salaryMin !== null && job.salaryMin !== undefined ? job.salaryMin.toLocaleString() : "N/A"} ${currency} – ${job.salaryMax !== null && job.salaryMax !== undefined ? job.salaryMax.toLocaleString() : "N/A"} ${currency}`;

  const applicationWindow =
    job.startDate && job.endDate
      ? `${formatWindowDate(job.startDate)} – ${formatWindowDate(job.endDate)}`
      : job.endDate
        ? `Deadline: ${formatWindowDate(job.endDate)}`
        : "Duration not specified";

  const jobType = job.type
    ? job.type.charAt(0).toUpperCase() + job.type.slice(1).toLowerCase()
    : "Not specified";

  const locationText = cleanLocation(job.location, job.company);

  return (
    <Card
      id={id}
      shadow={highlighted ? "md" : "sm"}
      radius="lg"
      withBorder
      className={`card-white ${classes.jobCard} ${highlighted ? `${classes.jobCardHighlighted} highlighted-job-card` : ""}`}
    >
      <Box style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm" mb="md">
          <Avatar
            src={job.logo || undefined}
            name={job.company || undefined}
            color="initials"
            allowedInitialsColors={["green"]}
            alt={job.company || "Company Logo"}
            radius="md"
            size={56}
            style={{ flexShrink: 0 }}
          >
            {(job.company || "CO").slice(0, 2).toUpperCase()}
          </Avatar>

          <Badge variant="outline" radius="sm" className={classes.typeBadge}>
            {jobType}
          </Badge>
        </Group>

        <Stack gap={6} style={{ width: "100%" }}>
          <Title order={3} size="h3" className={classes.jobTitle}>
            {job.title}
          </Title>
          <Text size="md" className={classes.companyName}>
            {formatCompanyName(job.company)}
          </Text>
        </Stack>

        <Box style={{ marginTop: "auto" }}>
          <Box className={classes.sectionDivider} />

          <Stack gap="sm">
            <Group gap="sm" wrap="nowrap" align="center">
              <IconMapPin size={18} stroke={1.8} className={classes.detailIcon} />
              <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                <Text className={classes.detailLabel}>Location</Text>
                <Text className={classes.detailValue} truncate="end" title={locationText}>
                  {locationText}
                </Text>
              </Stack>
            </Group>

            <Group gap="sm" wrap="nowrap" align="center">
              <IconWorld size={18} stroke={1.8} className={classes.detailIcon} />
              <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                <Text className={classes.detailLabel}>Region</Text>
                <Text className={classes.detailValue} truncate="end" title={job.countryName || undefined}>
                  {job.countryName ?? "N/A"}
                </Text>
              </Stack>
            </Group>

            <Group gap="sm" wrap="nowrap" align="center">
              <IconCash size={18} stroke={1.8} className={classes.detailIcon} />
              <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                <Text className={classes.detailLabel}>{salaryLabel}</Text>
                <Text className={classes.detailValue}>{salaryText}</Text>
              </Stack>
            </Group>

            <Group gap="sm" wrap="nowrap" align="center">
              <IconCalendar size={18} stroke={1.8} className={classes.detailIcon} />
              <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
                <Text className={classes.detailLabel}>Post Duration</Text>
                <Text className={classes.detailValue}>{applicationWindow}</Text>
              </Stack>
            </Group>
          </Stack>

          <Box className={classes.sectionDivider} />

          {footerVariant === "link" ? (
            <Group justify="flex-end" pt="xs">
              <Anchor
                component="button"
                type="button"
                size="sm"
                c="#16A34A"
                fw={700}
                className={classes.viewJobBtn}
                onClick={(e) => {
                  e.stopPropagation();
                  if (onActionClick) {
                    onActionClick();
                  } else {
                    onCardClick();
                  }
                }}
              >
                <span>{actionLabel}</span>
                <span className={classes.viewJobChevrons} aria-hidden="true">
                  <IconChevronRight size={15} stroke={2.3} className={`${classes.viewJobChevron} ${classes.viewJobChevron1}`} />
                  <IconChevronRight size={15} stroke={2.3} className={`${classes.viewJobChevron} ${classes.viewJobChevron2}`} />
                  <IconChevronRight size={15} stroke={2.3} className={`${classes.viewJobChevron} ${classes.viewJobChevron3}`} />
                </span>
              </Anchor>
            </Group>
          ) : (
            <Button
              fullWidth
              className={classes.ctaButton}
              rightSection={<IconChevronRight size={16} stroke={2.2} />}
              onClick={(e) => {
                e.stopPropagation();
                if (onActionClick) {
                  onActionClick();
                } else {
                  onCardClick();
                }
              }}
            >
              {actionLabel}
            </Button>
          )}
        </Box>
      </Box>
    </Card>
  );
}
