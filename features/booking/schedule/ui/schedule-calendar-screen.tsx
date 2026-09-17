import {
  View,
  Text,
  Pressable,
  StyleSheet,
  FlatList,
  useWindowDimensions,
  type ViewToken,
} from "react-native";
import { useCallback, useMemo, useRef, useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { addMonths, startOfMonth, format } from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { DropdownButton } from "@/shared/ui/dropdown-button";
import { useContentWidth } from "@/shared/ui/content-container";
import { useResources } from "@/features/booking/resources/hooks/use-resources";
import {
  useWeeklyHours,
  useDateOverrides,
} from "@/features/booking/resources/hooks/use-availability";
import type {
  WeeklyHoursSlot,
  DateOverride,
} from "@/features/booking/resources/types/resource.type";
import { useScheduleEvents } from "../hooks/use-schedule-events";
import type { ScheduleEvent } from "../types/schedule-event.type";
import { MonthGrid, monthCellSize, monthGridHeight } from "./month-grid";
import { DayDetailSheet } from "./day-detail-sheet";
import { ManageBookingSheet } from "./manage-booking-sheet";
import { AppointmentDetailSheet } from "@/features/booking/appointments/ui/appointment-detail-sheet";
import { useAppointment } from "@/features/booking/appointments/hooks/use-appointments";
import { EmptyState } from "@/shared/ui/empty-state";
import PlantIllustration from "@/assets/illustrations/plant.svg";

// Continuous month-list, like iOS Calendar's month view, instead of a
// single grid with prev/next buttons — a fixed 27-month window (13 back,
// 13 forward from today) rather than true infinite loading, since that
// covers realistic booking-lookback/lookahead use without the extra
// complexity of dynamically growing the list as the user nears either
// edge.
const MONTHS_BEFORE = 13;
const MONTHS_AFTER = 13;
const TODAY_MONTH = startOfMonth(new Date());

function buildMonthWindow() {
  const months: Date[] = [];
  for (let i = -MONTHS_BEFORE; i <= MONTHS_AFTER; i++) {
    months.push(addMonths(TODAY_MONTH, i));
  }
  return months;
}
const MONTH_WINDOW = buildMonthWindow();

// Shared so a month with no events keeps the same array identity between
// renders — a fresh [] would defeat MonthGrid's memo for exactly the
// months that have the least reason to re-render.
const EMPTY_EVENTS: ScheduleEvent[] = [];
const MONTH_GAP_HEIGHT = 20;

// Every month shows weekday labels (see renderItem below), so this is a
// fixed calculation per month — computed once at module scope since
// MONTH_WINDOW never changes at runtime, giving FlatList's getItemLayout
// exact offsets without re-deriving them on every render.
const ITEM_LAYOUTS = (() => {
  let offset = 0;
  return MONTH_WINDOW.map((month) => {
    const length = monthGridHeight(month, true);
    const layout = { length, offset, index: 0 };
    offset += length + MONTH_GAP_HEIGHT;
    return layout;
  }).map((layout, index) => ({ ...layout, index }));
})();

const EMPTY_SLOTS: WeeklyHoursSlot[] = [];
const EMPTY_OVERRIDES: DateOverride[] = [];

export function ScheduleCalendarScreen() {
  const contentWidth = useContentWidth();
  const { width: windowWidth } = useWindowDimensions();
  const containerWidth = Math.min(windowWidth, 720);
  const { cellSize, rowWidth } = monthCellSize(containerWidth);

  const [visibleMonth, setVisibleMonth] = useState(TODAY_MONTH);
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(
    null,
  );
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [dayDetailOpen, setDayDetailOpen] = useState(false);
  const [viewingAppointmentId, setViewingAppointmentId] = useState<
    string | null
  >(null);
  const [manageOpen, setManageOpen] = useState(false);

  const { data: resources = [], isLoading: resourcesLoading } =
    useResources();

  const activeResourceId =
    selectedResourceId ?? (resources.length > 0 ? resources[0].id : null);

  // Stable empty-array fallbacks (module-level, not a fresh [] literal
  // per render) so MonthGrid's React.memo isn't defeated while these
  // queries are still loading.
  const { data: weeklyHours = EMPTY_SLOTS } = useWeeklyHours(activeResourceId);
  const { data: overrides = EMPTY_OVERRIDES } =
    useDateOverrides(activeResourceId);

  // Events are fetched for a window around the visible month rather than
  // per-month or for the whole 27-month list — a moving ±1 month range
  // keeps the query cheap while still covering adjacent months the user
  // is likely to scroll into next, without refetching on every frame of
  // scroll.
  const range = useMemo(() => {
    const from = addMonths(visibleMonth, -1);
    const to = addMonths(visibleMonth, 2);
    return {
      from: format(from, "yyyy-MM-dd"),
      to: format(to, "yyyy-MM-dd'T'23:59:59"),
    };
  }, [visibleMonth]);

  const { events, isLoading: eventsLoading } = useScheduleEvents(range);

  /**
   * Events split by month, once, rather than every month holding all of
   * them.
   *
   * Scrolling changes `range`, which refetches, which gives `events` a new
   * identity — so every mounted MonthGrid re-rendered and rebuilt a map of
   * the whole event set. With twenty-seven months in the window that is
   * twenty-seven passes over the same array per scroll, which is what the
   * "slow to update" warning was measuring.
   *
   * A month whose own events did not change now keeps its array identity
   * and React.memo stops it re-rendering at all.
   */
  const eventsByMonth = useMemo(() => {
    const map = new Map<string, ScheduleEvent[]>();
    for (const e of events) {
      // Keyed off the local date, not the ISO string: MonthGrid groups
      // its days locally, so slicing "yyyy-MM" from a UTC timestamp would
      // put a late-evening appointment on the last of the month into the
      // next one and drop it from the grid entirely.
      const key = format(new Date(e.startAt), "yyyy-MM");
      const existing = map.get(key);
      if (existing) existing.push(e);
      else map.set(key, [e]);
    }
    return map;
  }, [events]);

  const {
    data: viewingAppointment = null,
    isLoading: viewingLoading,
    isError: viewingError,
  } = useAppointment(viewingAppointmentId);

  const openDay = useCallback((date: Date) => {
    setSelectedDate(date);
    setDayDetailOpen(true);
  }, []);

  const onEventPress = useCallback((appointmentId: string) => {
    setViewingAppointmentId(appointmentId);
  }, []);

  // Tracks whichever month is most visible in the viewport so the header
  // label and event-fetch window follow scroll position instead of a
  // button-driven "current month" state.
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const first = viewableItems[0]?.item as Date | undefined;
      if (first) setVisibleMonth(startOfMonth(first));
    },
    [],
  );

  const viewabilityConfig = useMemo(
    () => ({ itemVisiblePercentThreshold: 40 }),
    [],
  );

  // Stable function identity so FlatList (and MonthGrid's own React.memo)
  // don't treat every month as changed just because the parent re-rendered
  // — previously this was an inline arrow defined fresh each render,
  // which is exactly what the "VirtualizedList slow to update" warning
  // was pointing at: every visible MonthGrid re-rendering on any parent
  // state change, not just the months whose actual props changed.
  const renderItem = useCallback(
    ({ item }: { item: Date }) => (
      <MonthGrid
        month={item}
        cellSize={cellSize}
        rowWidth={rowWidth}
        showWeekdayLabels
        events={eventsByMonth.get(format(item, "yyyy-MM")) ?? EMPTY_EVENTS}
        weeklyHours={weeklyHours}
        overrides={overrides}
        onDayPress={openDay}
        onEventPress={onEventPress}
      />
    ),
    [
      cellSize,
      rowWidth,
      eventsByMonth,
      weeklyHours,
      overrides,
      openDay,
      onEventPress,
    ],
  );

  const renderSeparator = useCallback(
    () => <View style={styles.monthGap} />,
    [],
  );

  const listRef = useRef<FlatList<Date>>(null);
  const goToToday = () => {
    const index = MONTH_WINDOW.findIndex(
      (m) => m.getTime() === TODAY_MONTH.getTime(),
    );
    if (index >= 0) listRef.current?.scrollToIndex({ index, animated: true });
  };

  if (!resourcesLoading && resources.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader title="Schedule" />
          <EmptyState
            illustration={PlantIllustration}
            title="No staff yet"
            description="Add a staff member before managing their schedule."
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader
          title="Schedule"
          right={
            <Pressable
              style={styles.manageBtn}
              onPress={() => setManageOpen(true)}
              hitSlop={8}
            >
              <Feather name="settings" size={18} color={Colors.foreground} />
            </Pressable>
          }
        />

        <View style={styles.toolbar}>
          {resources.length > 1 ? (
            <DropdownButton
              label="Staff"
              value={activeResourceId ?? ""}
              options={resources.map((r) => ({ label: r.name, value: r.id }))}
              onChange={setSelectedResourceId}
              icon="user"
            />
          ) : (
            <Text style={styles.resourceName}>
              {resources[0]?.name ?? ""}
            </Text>
          )}

          <View style={styles.monthHeader}>
            <Text style={styles.monthHeaderLabel}>
              {format(visibleMonth, "MMMM yyyy")}
            </Text>
            <Pressable
              onPress={goToToday}
              hitSlop={8}
              style={styles.todayBtn}
            >
              <Text style={styles.todayBtnText}>Today</Text>
            </Pressable>
          </View>
        </View>

        <FlatList
          ref={listRef}
          data={MONTH_WINDOW}
          keyExtractor={(m) => format(m, "yyyy-MM")}
          initialScrollIndex={MONTHS_BEFORE}
          getItemLayout={(_, index) => ITEM_LAYOUTS[index]}
          // Trims how many off-screen months stay mounted — safe with
          // getItemLayout supplying exact offsets, and cuts down the
          // "VirtualizedList slow to update" cost of 27 heavy MonthGrids
          // sitting in memory at once.
          windowSize={5}
          maxToRenderPerBatch={3}
          updateCellsBatchingPeriod={50}
          removeClippedSubviews
          // getItemLayout above should make this unreachable in normal
          // operation, but kept as a safety net in case actual rendered
          // heights ever drift from monthGridHeight's estimate (e.g. a
          // future style change to MonthGrid not mirrored there).
          onScrollToIndexFailed={(info) => {
            setTimeout(() => {
              listRef.current?.scrollToIndex({
                index: info.index,
                animated: false,
              });
            }, 100);
          }}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          renderItem={renderItem}
          ItemSeparatorComponent={renderSeparator}
        />

        {eventsLoading && (
          <Text style={styles.loadingText}>Loading appointments…</Text>
        )}
      </View>

      <DayDetailSheet
        // Two stacked native Modals (this + AppointmentDetailSheet) freeze
        // the screen's touch input on iOS — close this one the instant an
        // appointment is opened from within it, and only reopen once the
        // appointment sheet is fully dismissed, so at most one is ever
        // mounted at a time.
        open={dayDetailOpen && !viewingAppointmentId}
        onClose={() => {
          setDayDetailOpen(false);
          setSelectedDate(null);
        }}
        date={selectedDate}
        resourceId={activeResourceId}
        weeklyHours={weeklyHours}
        events={events}
        onViewEvent={(appointmentId) => setViewingAppointmentId(appointmentId)}
      />

      <AppointmentDetailSheet
        open={!!viewingAppointmentId}
        onClose={() => {
          setViewingAppointmentId(null);
          if (selectedDate) setDayDetailOpen(true);
        }}
        appointment={viewingAppointment}
        isLoading={viewingLoading}
        isError={viewingError}
      />

      <ManageBookingSheet
        open={manageOpen}
        onClose={() => setManageOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  contentColumn: { flex: 1 },
  manageBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#fff",
  },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
  },
  resourceName: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  monthHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  monthHeaderLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
  },
  todayBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: Colors.muted,
  },
  todayBtnText: { fontSize: 12, fontWeight: "600", color: Colors.primary },
  listContent: { paddingTop: 8, paddingBottom: 24 },
  monthGap: { height: MONTH_GAP_HEIGHT },
  loadingText: {
    textAlign: "center",
    fontSize: 12,
    color: Colors.foregroundMuted,
    marginTop: 10,
  },
});
