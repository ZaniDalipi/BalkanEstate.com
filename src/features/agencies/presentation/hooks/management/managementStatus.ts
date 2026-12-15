/** The form's shared busy flag and error line, which every action of the section drives. */
export interface ManagementStatus {
  setError: (message: string) => void;
  setLoading: (loading: boolean) => void;
}

