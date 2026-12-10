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
import { router } from "expo-router";
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  addMonths,
  addWeeks,
  startOfMonth,
  startOfWeek,
  endOfWeek,
  format,
} from "date-fns";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { WashHeader } from "@/shared/ui/wash-header";
import { SheetModal } from "@/shared/ui/sheet-modal";
import { useContentWidth } from "@/shared/ui/content-container";
import { useTabBarHeight } from "@/shared/hooks/use-tab-bar-height";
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
import { MonthGrid, monthCellSize, monthWeekCount } from "./month-grid";
import { WeekGrid } from "./week-grid";
import { DayDetailSheet } from "./day-detail-sheet";
import { ManageBookingSheet } from "./manage-booking-sheet";
import { EmptyState } from "@/shared/ui/empty-state";
import { OptionSheet } from "@/shared/ui/option-sheet";
import { WeekStripDayList, weekOf } from "./week-strip-day-list";

// One month per screen, paged — a month is a unit a merchant thinks in,
// and a continuous scroll of part-months meant the grid never lined up
// with the label above it.
//
// The window starts at a year either side of today and grows only when
// the merchant actually reaches an edge (see extendBack/extendForward).
// Loading three years upfront cost memory and mount time for months
// almost nobody opens; a year is already further than most booking
// lookahead goes.
const INITIAL_MONTHS_BEFORE = 12;
const INITIAL_MONTHS_AFTER = 12;
/** How much further each edge request reaches. A year at a time, so
 * someone genuinely navigating to next year gets there in one step. */
const WINDOW_EXTENSION_MONTHS = 12;
const TODAY_MONTH = startOfMonth(new Date());

// The week view gets the same treatment: a rolling window that extends at
// the edges rather than a fixed span loaded upfront.
const TODAY_WEEK = startOfWeek(new Date(), { weekStartsOn: 0 });
const INITIAL_WEEKS_BEFORE = 8;
const INITIAL_WEEKS_AFTER = 16;
const WEEK_EXTENSION = 12;

function buildWeekWindow(before: number, after: number) {
  const weeks: Date[] = [];
  for (let i = -before; i <= after; i++) weeks.push(addWeeks(TODAY_WEEK, i));
  return weeks;
}

// "day": the redesign's K2, a week strip over the day's bookings, and
// the default. The week grid and the month stay one tap away.
type CalendarView = "day" | "week" | "month";

const VIEW_OPTIONS: { label: string; value: CalendarView; description: string }[] = [
  { label: "Day list", value: "day", description: "A week strip and the day's bookings" },
  { label: "Week", value: "week", description: "Every day of the week by the hour" },
  { label: "Month", value: "month", description: "How busy each day of the month is" },
];

function buildMonthWindow(before: number, after: number) {
  const months: Date[] = [];
  for (let i = -before; i <= after; i++) {
    months.push(addMonths(TODAY_MONTH, i));
  }
  return months;
}

// Shared so a month with no events keeps the same array identity between
// renders — a fresh [] would defeat MonthGrid's memo for exactly the
// months that have the least reason to re-render.
const EMPTY_EVENTS: ScheduleEvent[] = [];

// The month label and weekday header sit above the grid inside each page,
// so the rows get whatever is left. Measured on first layout rather than
// duplicated from MonthGrid's styles — a hardcoded guess that drifts by a
// few pixels either overflows the page or leaves a gap at the bottom, and
// neither is visible until you look at a 6-week month on a short screen.
// The fallback only applies for the first frame, before onLayout fires.
const MONTH_CHROME_FALLBACK = 71;


const EMPTY_SLOTS: WeeklyHoursSlot[] = [];
const EMPTY_OVERRIDES: DateOverride[] = [];

export function ScheduleCalendarScreen() {
  const contentWidth = useContentWidth();
  const tabBarHeight = useTabBarHeight();
  // Just the floating dock: the AI Assistant button is hidden on this tab (see
  // (tabs)/_layout.tsx) precisely so the grid gets this space back.
  const bottomInset = tabBarHeight;
  const { width: windowWidth } = useWindowDimensions();
  const containerWidth = Math.min(windowWidth, 720);
  const { cellSize, rowWidth } = monthCellSize(containerWidth);

  // The month list grows at either edge rather than being fixed at mount.
  // `before`/`after` are counts from today, so a single pair of numbers
  // describes the whole window and extending it is one setState.
  // Week is the default: it is the view a merchant works from day to day,
  // while the month grid answers "how busy is this month".
  const [view, setView] = useState<CalendarView>("day");
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [viewPickerOpen, setViewPickerOpen] = useState(false);

  const [weekRange, setWeekRange] = useState({
    before: INITIAL_WEEKS_BEFORE,
    after: INITIAL_WEEKS_AFTER,
  });
  const weeks = useMemo(
    () => buildWeekWindow(weekRange.before, weekRange.after),
    [weekRange],
  );
  const [visibleWeek, setVisibleWeek] = useState(TODAY_WEEK);

  const [monthRange, setMonthRange] = useState({
    before: INITIAL_MONTHS_BEFORE,
    after: INITIAL_MONTHS_AFTER,
  });
  const months = useMemo(
    () => buildMonthWindow(monthRange.before, monthRange.after),
    [monthRange],
  );

  // Measured rather than derived from window height: the list sits below a
  // header and toolbar whose heights vary with the device, and a month has
  // to fill exactly what's left over.
  const [listHeight, setListHeight] = useState(0);

  // Measured from the first rendered month; every month has identical
  // chrome, so one measurement serves them all.
  const [chromeHeight, setChromeHeight] = useState(MONTH_CHROME_FALLBACK);

  const listRef = useRef<FlatList<Date>>(null);

  const [visibleMonth, setVisibleMonth] = useState(TODAY_MONTH);
  const [selectedResourceId, setSelectedResourceId] = useState<string | null>(
    null,
  );
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [dayDetailOpen, setDayDetailOpen] = useState(false);
  const [manageOpen, setManageOpen] = useState(false);
  const [staffPickerOpen, setStaffPickerOpen] = useState(false);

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
    // The day list fetches its strip's week.
    if (view === "day") {
      return {
        from: format(weekOf(selectedDay), "yyyy-MM-dd"),
        to: format(
          endOfWeek(selectedDay, { weekStartsOn: 1 }),
          "yyyy-MM-dd'T'23:59:59",
        ),
      };
    }
    // The week view needs a much narrower window than the month view —
    // fetching three months to draw seven days would refetch on every
    // swipe for data no column can show.
    if (view === "week") {
      return {
        from: format(addWeeks(visibleWeek, -1), "yyyy-MM-dd"),
        to: format(
          endOfWeek(addWeeks(visibleWeek, 1), { weekStartsOn: 0 }),
          "yyyy-MM-dd'T'23:59:59",
        ),
      };
    }
    const from = addMonths(visibleMonth, -1);
    const to = addMonths(visibleMonth, 2);
    return {
      from: format(from, "yyyy-MM-dd"),
      to: format(to, "yyyy-MM-dd'T'23:59:59"),
    };
  }, [view, visibleWeek, visibleMonth, selectedDay]);

  const staffNames = useMemo(
    () => new Map(resources.map((r) => [r.id, r.name] as [string, string])),
    [resources],
  );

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

  const openDay = useCallback((date: Date) => {
    setSelectedDate(date);
    setDayDetailOpen(true);
  }, []);

  // Pushes the detail screen instead of mounting a sheet over this one.
  // The old sheet opened three more sheets, and two stacked native Modals
  // freeze touch input on iOS — the workaround that closed this screen's
  // day sheet first is no longer needed.
  const onEventPress = useCallback((appointmentId: string) => {
    router.push(`/(screens)/bookings/${appointmentId}` as never);
  }, []);

  /**
   * Loads another year before the current window.
   *
   * Prepending shifts every existing item's index, so the scroll offset
   * has to move with it or the merchant is silently thrown a year back
   * from where they were looking. maintainVisibleContentPosition can't do
   * this for a paged list, so the jump is explicit.
   */
  const extendBack = useCallback(() => {
    setMonthRange((prev) => {
      const next = { ...prev, before: prev.before + WINDOW_EXTENSION_MONTHS };
      requestAnimationFrame(() => {
        listRef.current?.scrollToIndex({
          index: WINDOW_EXTENSION_MONTHS,
          animated: false,
        });
      });
      return next;
    });
  }, []);

  const extendForward = useCallback(() => {
    setMonthRange((prev) => ({
      ...prev,
      after: prev.after + WINDOW_EXTENSION_MONTHS,
    }));
  }, []);

  // Tracks whichever month is most visible in the viewport so the header
  // label and event-fetch window follow scroll position instead of a
  // button-driven "current month" state.
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const first = viewableItems[0];
      if (!first) return;
      setVisibleMonth(startOfMonth(first.item as Date));

      // Backward equivalent of onEndReached: landing on the first month
      // means there's nowhere left to scroll, so pull in another year.
      if (first.index === 0) extendBack();
    },
    [extendBack],
  );

  // Higher than the old 40% now that pages snap: mid-swipe two months can
  // each clear a low threshold, which made the header label flicker
  // between them before settling.
  const viewabilityConfig = useMemo(
    () => ({ itemVisiblePercentThreshold: 60 }),
    [],
  );

  // Stable function identity so FlatList (and MonthGrid's own React.memo)
  // don't treat every month as changed just because the parent re-rendered
  // — previously this was an inline arrow defined fresh each render,
  // which is exactly what the "VirtualizedList slow to update" warning
  // was pointing at: every visible MonthGrid re-rendering on any parent
  // state change, not just the months whose actual props changed.
  const renderItem = useCallback(
    ({ item }: { item: Date }) => {
      // Divided by this month's own week count so every month fills the
      // page exactly: a 4-week month draws taller rows than a 6-week one,
      // and neither leaves a gap through which the next month shows.
      //
      // Floored, then the remainder is absorbed by the page rather than
      // left over — seven rows of a rounded-down height can fall several
      // pixels short of the viewport, which is enough for the next
      // month's first row to appear at the bottom.
      const cellHeight = listHeight
        ? Math.floor((listHeight - chromeHeight) / monthWeekCount(item))
        : undefined;
      return (
        // overflow hidden so the few pixels left over by flooring can
        // never reveal the page below.
        <View
          style={{ height: listHeight || undefined, overflow: "hidden" }}
        >
          <MonthGrid
            onChromeLayout={setChromeHeight}
            month={item}
            cellSize={cellSize}
            rowWidth={rowWidth}
            cellHeight={cellHeight}
            showWeekdayLabels
            events={eventsByMonth.get(format(item, "yyyy-MM")) ?? EMPTY_EVENTS}
            weeklyHours={weeklyHours}
            overrides={overrides}
            onDayPress={openDay}
            onEventPress={onEventPress}
          />
        </View>
      );
    },
    [
      cellSize,
      rowWidth,
      listHeight,
      chromeHeight,
      eventsByMonth,
      weeklyHours,
      overrides,
      openDay,
      onEventPress,
    ],
  );

  const weekListRef = useRef<FlatList<Date>>(null);

  const goToToday = () => {
    if (view === "day") {
      setSelectedDay(new Date());
      return;
    }
    if (view === "week") {
      weekListRef.current?.scrollToIndex({
        index: weekRange.before,
        animated: true,
      });
      return;
    }
    if (monthRange.before >= 0) {
      listRef.current?.scrollToIndex({ index: monthRange.before, animated: true });
    }
  };

  const extendWeeksBack = useCallback(() => {
    setWeekRange((prev) => {
      requestAnimationFrame(() => {
        weekListRef.current?.scrollToIndex({
          index: WEEK_EXTENSION,
          animated: false,
        });
      });
      return { ...prev, before: prev.before + WEEK_EXTENSION };
    });
  }, []);

  const onWeekViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const first = viewableItems[0];
      if (!first) return;
      setVisibleWeek(startOfWeek(first.item as Date, { weekStartsOn: 0 }));
      if (first.index === 0) extendWeeksBack();
    },
    [extendWeeksBack],
  );

  const renderWeek = useCallback(
    ({ item }: { item: Date }) => (
      <View style={{ width: containerWidth }}>
        <WeekGrid
          week={item}
          width={containerWidth}
          bottomInset={bottomInset}
          events={events}
          weeklyHours={weeklyHours}
          overrides={overrides}
          onDayPress={openDay}
          onEventPress={onEventPress}
        />
      </View>
    ),
    [
      containerWidth,
      bottomInset,
      events,
      weeklyHours,
      overrides,
      openDay,
      onEventPress,
    ],
  );

  if (!resourcesLoading && resources.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        <View style={[styles.contentColumn, contentWidth]}>
          <WashHeader title="Calendar" />
          <EmptyState
            icon="calendar"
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
          title="Calendar"
          right={
            <>
              {/* Only with someone to switch between — a picker offering
                  one option is a control that does nothing. */}
              {resources.length > 1 && (
                <Pressable
                  style={styles.manageBtn}
                  onPress={() => setStaffPickerOpen(true)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Choose staff member"
                >
                  <Feather name="user" size={18} color={Colors.foreground} />
                </Pressable>
              )}

              {/* Three views now, so a picker: the icon shows the one
                  you're on. */}
              <Pressable
                style={styles.manageBtn}
                onPress={() => setViewPickerOpen(true)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Change calendar view"
              >
                {/* MaterialCommunityIcons for the month icon: Feather's
                    "calendar" is a bare box, while calendar-month-outline
                    carries the dot grid that reads as a month at a glance.
                    Sized up slightly to match the 18px Feather cog beside
                    it, which draws heavier for its nominal size. */}
                {view === "month" ? (
                  <MaterialCommunityIcons
                    name="calendar-month-outline"
                    size={20}
                    color={Colors.foreground}
                  />
                ) : view === "week" ? (
                  <MaterialCommunityIcons
                    name="calendar-week-outline"
                    size={20}
                    color={Colors.foreground}
                  />
                ) : (
                  <Feather name="list" size={18} color={Colors.foreground} />
                )}
              </Pressable>
              <Pressable
                style={styles.manageBtn}
                onPress={() => setManageOpen(true)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Schedule settings"
              >
                <Feather name="settings" size={18} color={Colors.foreground} />
              </Pressable>
            </>
          }
        />

        {/* The month centres on its own, with the staff name beneath it
            rather than opposite: with several staff, whose schedule this
            is qualifies the month rather than competing with it, and the
            picker that changes it lives in the header above. */}
        <Pressable onPress={goToToday} hitSlop={8} style={styles.toolbar}>
          <Text style={styles.monthHeaderLabel}>
            {view === "day"
              ? format(selectedDay, "MMMM yyyy")
              : view === "week"
                ? format(visibleWeek, "MMMM yyyy")
                : format(visibleMonth, "MMMM yyyy")}
          </Text>
          {resources.length > 1 && (
            <Text style={styles.resourceName} numberOfLines={1}>
              {resources.find((r) => r.id === activeResourceId)?.name ?? ""}
            </Text>
          )}
        </Pressable>

        <View
          style={styles.listWrap}
          onLayout={(e) =>
            setListHeight(
              Math.max(0, e.nativeEvent.layout.height - bottomInset),
            )
          }
        >
          {view === "day" && (
            <WeekStripDayList
              day={selectedDay}
              onDayChange={setSelectedDay}
              events={events}
              staffNames={staffNames}
              loading={eventsLoading}
              bottomInset={bottomInset}
              onEventPress={onEventPress}
            />
          )}

          {/* Week view is a horizontal pager — a week swipes sideways the
              way a calendar turns pages, while months stack vertically. */}
          {view === "week" && (
            <FlatList
              ref={weekListRef}
              data={weeks}
              keyExtractor={(w) => format(w, "yyyy-'W'II")}
              initialScrollIndex={weekRange.before}
              getItemLayout={(_, index) => ({
                length: containerWidth,
                offset: containerWidth * index,
                index,
              })}
              horizontal
              pagingEnabled
              decelerationRate="fast"
              snapToInterval={containerWidth}
              snapToAlignment="start"
              windowSize={3}
              maxToRenderPerBatch={2}
              initialNumToRender={1}
              removeClippedSubviews
              onEndReached={() =>
                setWeekRange((prev) => ({
                  ...prev,
                  after: prev.after + WEEK_EXTENSION,
                }))
              }
              onEndReachedThreshold={0.5}
              onScrollToIndexFailed={(info) => {
                setTimeout(() => {
                  weekListRef.current?.scrollToIndex({
                    index: info.index,
                    animated: false,
                  });
                }, 100);
              }}
              onViewableItemsChanged={onWeekViewableItemsChanged}
              viewabilityConfig={viewabilityConfig}
              showsHorizontalScrollIndicator={false}
              renderItem={renderWeek}
            />
          )}

          {view === "month" && listHeight > 0 && (
            <FlatList
              ref={listRef}
              data={months}
              keyExtractor={(m) => format(m, "yyyy-MM")}
              initialScrollIndex={monthRange.before}
              // Every page is exactly the viewport, so offsets are the
              // index times the height — no measuring, and scrollToIndex
              // always lands cleanly.
              getItemLayout={(_, index) => ({
                length: listHeight,
                offset: listHeight * index,
                index,
              })}
              pagingEnabled
              decelerationRate="fast"
              snapToInterval={listHeight}
              snapToAlignment="start"
              // Only a few months stay mounted: each is now a full screen
              // of cells, so the cost of keeping spares is much higher
              // than it was for the old short grids.
              windowSize={3}
              maxToRenderPerBatch={2}
              initialNumToRender={1}
              updateCellsBatchingPeriod={50}
              removeClippedSubviews
              // Reaching either edge loads another year. onEndReached
              // covers forward; backward has no built-in equivalent, so
              // the first item becoming visible stands in for it.
              onEndReached={extendForward}
              onEndReachedThreshold={0.5}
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
              renderItem={renderItem}
            />
          )}
        </View>

        {eventsLoading && (
          <Text style={styles.loadingText}>Loading appointments…</Text>
        )}
      </View>

      <OptionSheet
        open={viewPickerOpen}
        title="Calendar view"
        options={VIEW_OPTIONS}
        value={view}
        onSelect={(v) => {
          setView(v);
          setViewPickerOpen(false);
        }}
        onClose={() => setViewPickerOpen(false)}
      />

      <DayDetailSheet
        open={dayDetailOpen}
        onClose={() => {
          setDayDetailOpen(false);
          setSelectedDate(null);
        }}
        date={selectedDate}
        resourceId={activeResourceId}
        weeklyHours={weeklyHours}
        events={events}
        onViewEvent={onEventPress}
      />

      {/* Mirrors DropdownButton's own picker sheet — that component
          couples its trigger to its sheet, so the markup is repeated here
          rather than the trigger being a pill in the toolbar. */}
      <SheetModal
        visible={staffPickerOpen}
        onClose={() => setStaffPickerOpen(false)}
      >
        <Text style={styles.pickerLabel}>Staff</Text>
        <View style={styles.pickerGroup}>
          {resources.map((r) => {
            const active = r.id === activeResourceId;
            return (
              <Pressable
                key={r.id}
                style={[styles.pickerOption, active && styles.pickerOptionActive]}
                onPress={() => {
                  setSelectedResourceId(r.id);
                  setStaffPickerOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.pickerOptionText,
                    active && styles.pickerOptionTextActive,
                  ]}
                >
                  {r.name}
                </Text>
                {active && (
                  <Feather name="check" size={16} color={Colors.primary} />
                )}
              </Pressable>
            );
          })}
        </View>
      </SheetModal>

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
    alignItems: "center",
    paddingHorizontal: 16,
    // Enough that the month reads as a heading over the grid rather than
    // the first row of it. Applies to both views, whose own day headers
    // sit directly beneath this.
    paddingBottom: 20,
    gap: 2,
  },
  // The month leads; the staff name sits under it as a qualifier, so it
  // is smaller and muted rather than a second title of equal weight.
  monthHeaderLabel: {
    fontSize: 15,
    fontWeight: "600",
    color: Colors.foreground,
  },
  resourceName: { fontSize: 12, color: Colors.foregroundMuted },
  pickerLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: Colors.placeholder,
    marginBottom: 10,
  },
  pickerGroup: { gap: 2 },
  pickerOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 12,
  },
  pickerOptionActive: { backgroundColor: Colors.primaryLight },
  pickerOptionText: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.foregroundMuted,
  },
  pickerOptionTextActive: { color: Colors.primary, fontWeight: "600" },
  listWrap: { flex: 1 },
  loadingText: {
    textAlign: "center",
    fontSize: 12,
    color: Colors.foregroundMuted,
    marginTop: 10,
  },
});
