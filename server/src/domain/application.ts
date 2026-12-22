// Job applications (people who applied to a job post).

// Status of a new application (also the SQL column default).
export {
  APPLICATION_STATUS_PENDING,
  APPLICATION_STATUSES,
  type ApplicationStatus,
} from "../../../shared/applicationStatus.js";

// One application as the API returns it.
// "jobId" is a string for backwards compatibility; the database stores jobPostId.
export interface ApplicationData {
  id: number;
  jobId: string;
  name: string;
  email: string;
  phone: string;
  birthDate: string;
  status: string;
  cvPath: string;
  appliedAt: string;
}
