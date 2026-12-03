<script lang="ts">
	import { getLocalTimeZone, parseDate, today, type DateValue } from '@internationalized/date';
	import { CalendarDays, ChevronLeft, ChevronRight } from '@lucide/svelte';
	import { Calendar as CalendarPrimitive, Popover } from 'bits-ui';
	import Button from '#lib/components/ui/button/button.svelte';

	let {
		value,
		mode,
		onChange
	}: {
		value: string | null;
		mode: 'date' | 'datetime';
		onChange: (value: string | null) => void;
	} = $props();

	const timezone = getLocalTimeZone();
	const currentYear = new Date().getFullYear();
	const years = Array.from({ length: 201 }, (_, index) => currentYear - 100 + index);
	const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });
	const dateTimeFormatter = new Intl.DateTimeFormat('fr-FR', {
		dateStyle: 'short',
		timeStyle: 'short'
	});

	let open = $state(false);
	let placeholder = $state<DateValue>(today(timezone));

	const selectedDate = $derived(parseValueDate(value, mode));
	const timeValue = $derived(localDateTime(value)?.slice(11, 16) ?? '00:00');
	const triggerLabel = $derived(getTriggerLabel(value, mode, selectedDate));

	$effect(() => {
		if (selectedDate) placeholder = selectedDate;
	});

	function localDateTime(value: string | null) {
		if (!value) return null;
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return null;
		const pad = (part: number) => String(part).padStart(2, '0');
		return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
	}

	function parseValueDate(value: string | null, mode: 'date' | 'datetime') {
		if (!value) return undefined;
		const localDate = mode === 'datetime' ? localDateTime(value)?.slice(0, 10) : value;
		if (!localDate) return undefined;

		try {
			return parseDate(localDate);
		} catch (error) {
			if (error instanceof RangeError) return undefined;
			throw error;
		}
	}

	function getTriggerLabel(
		value: string | null,
		mode: 'date' | 'datetime',
		date: DateValue | undefined
	) {
		if (!value || !date) return 'Choisir une date';
		if (mode === 'date') return dateFormatter.format(date.toDate(timezone));

		const dateTime = new Date(value);
		return Number.isNaN(dateTime.getTime())
			? 'Choisir une date'
			: dateTimeFormatter.format(dateTime);
	}

	function selectDate(date: DateValue | undefined) {
		if (!date) return;

		if (mode === 'date') {
			onChange(date.toString());
		} else {
			onChange(new Date(`${date.toString()}T${timeValue}`).toISOString());
		}
		open = false;
	}

	function updateTime(event: Event) {
		const time = (event.currentTarget as HTMLInputElement).value;
		if (!time) return;

		onChange(new Date(`${(selectedDate ?? placeholder).toString()}T${time}`).toISOString());
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				variant="outline"
				size="xs"
				class="w-full min-w-0 text-start justify-baseline"
				aria-label={triggerLabel}
				data-empty={!value}
			>
				<CalendarDays class="size-3.5 shrink-0 text-muted-foreground" />
				<span class="truncate">{triggerLabel}</span>
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Portal>
		<Popover.Content
			align="start"
			sideOffset={4}
			class="z-50 w-auto rounded-md border bg-popover p-0 text-popover-foreground shadow-md outline-none"
		>
			<CalendarPrimitive.Root
				type="single"
				value={selectedDate}
				onValueChange={selectDate}
				{placeholder}
				onPlaceholderChange={(date) => (placeholder = date)}
				calendarLabel="Date"
				locale="fr-FR"
				weekdayFormat="short"
				monthFormat="long"
				preventDeselect
				class="p-3"
			>
				{#snippet children({ months, weekdays })}
					<CalendarPrimitive.Header class="mb-2 flex items-center gap-1">
						<CalendarPrimitive.MonthSelect
							class="h-8 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm capitalize outline-none focus-visible:ring-2 focus-visible:ring-ring"
						/>
						<CalendarPrimitive.YearSelect
							{years}
							class="h-8 w-20 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
						/>
						<CalendarPrimitive.PrevButton
							class="inline-flex size-8 items-center justify-center rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							aria-label="Mois précédent"
						>
							<ChevronLeft class="size-4" />
						</CalendarPrimitive.PrevButton>
						<CalendarPrimitive.NextButton
							class="inline-flex size-8 items-center justify-center rounded-md border border-input bg-background hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
							aria-label="Mois suivant"
						>
							<ChevronRight class="size-4" />
						</CalendarPrimitive.NextButton>
					</CalendarPrimitive.Header>
					{#each months as month (month.value.toString())}
						<CalendarPrimitive.Grid class="w-full border-collapse">
							<CalendarPrimitive.GridHead>
								<CalendarPrimitive.GridRow class="flex">
									{#each weekdays as weekday (weekday)}
										<CalendarPrimitive.HeadCell
											class="flex size-8 items-center justify-center text-[0.8rem] font-normal text-muted-foreground"
										>
											{weekday}
										</CalendarPrimitive.HeadCell>
									{/each}
								</CalendarPrimitive.GridRow>
							</CalendarPrimitive.GridHead>
							<CalendarPrimitive.GridBody>
								{#each month.weeks as week (week[0]?.toString())}
									<CalendarPrimitive.GridRow class="mt-1 flex w-full">
										{#each week as date (date.toString())}
											<CalendarPrimitive.Cell
												{date}
												month={month.value}
												class="relative p-0 text-center text-sm"
											>
												<CalendarPrimitive.Day
													class="inline-flex size-8 items-center justify-center rounded-md p-0 text-sm font-normal text-foreground hover:bg-accent hover:text-accent-foreground focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none data-[outside-month]:text-muted-foreground data-[outside-month]:opacity-50 data-[selected]:bg-primary data-[selected]:text-primary-foreground data-[today]:bg-accent"
												/>
											</CalendarPrimitive.Cell>
										{/each}
									</CalendarPrimitive.GridRow>
								{/each}
							</CalendarPrimitive.GridBody>
						</CalendarPrimitive.Grid>
					{/each}
				{/snippet}
			</CalendarPrimitive.Root>
			{#if mode === 'datetime'}
				<label
					class="flex items-center justify-between gap-3 border-t px-3 py-2.5 text-sm text-muted-foreground"
				>
					Heure
					<input
						type="time"
						step="60"
						value={timeValue}
						class="h-8 rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
						onchange={updateTime}
					/>
				</label>
			{/if}
		</Popover.Content>
	</Popover.Portal>
</Popover.Root>
