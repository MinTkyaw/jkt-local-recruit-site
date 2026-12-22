import { useState } from "react";
import { ActionIcon, Button, Group, Text, TextInput } from "@mantine/core";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { getPaginationRange } from "../utils/pagination";

interface AppPaginationProps {
	currentPage: number;
	totalPages: number;
	onPageChange: (page: number) => void;
	mt?: number | string;
	mb?: number | string;
}

export default function AppPagination({
	currentPage,
	totalPages,
	onPageChange,
	mt = 45,
	mb = 0,
}: AppPaginationProps) {
	const [goToInput, setGoToInput] = useState("");
	const pageNumbers = getPaginationRange(currentPage, totalPages);
	const isGoDisabled =
		!goToInput || Number(goToInput) < 1 || Number(goToInput) > totalPages;

	const handleGoToPage = () => {
		const n = Number(goToInput);
		if (n >= 1 && n <= totalPages) {
			onPageChange(n);
			setGoToInput("");
		}
	};

	return (
		<Group justify="center" align="center" gap={32} mt={mt} mb={mb} wrap="wrap">
			<Group gap={4} align="center">
				<ActionIcon
					variant="outline"
					className="pagination-arrow-btn"
					size={36}
					radius="sm"
					disabled={currentPage <= 1}
					onClick={() => onPageChange(Math.max(1, currentPage - 1))}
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
							variant={currentPage === item ? "filled" : "outline"}
							color="green"
							className={currentPage === item ? undefined : "pagination-number-btn"}
							size={36}
							radius="sm"
							onClick={() => onPageChange(item)}
							aria-label={`Page ${item}`}
							style={
								currentPage === item
									? {
											backgroundColor: "#16A34A",
											color: "#FFFFFF",
											borderRadius: 4,
										}
									: undefined
							}
						>
							{item}
						</ActionIcon>
					),
				)}

				<ActionIcon
					variant="outline"
					className="pagination-arrow-btn"
					size={36}
					radius="sm"
					disabled={currentPage >= totalPages}
					onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
					aria-label="Next page"
				>
					<IconChevronRight size={18} />
				</ActionIcon>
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
					className={isGoDisabled ? undefined : "btn-primary"}
					onClick={handleGoToPage}
					disabled={isGoDisabled}
					style={{ borderRadius: 4 }}
				>
					Go
				</Button>
			</Group>
		</Group>
	);
}
