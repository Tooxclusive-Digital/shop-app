import { Component, type ReactNode } from "react";
import { View, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ErrorState } from "./error-state";
import { Colors } from "../constants/colors";

type Props = { children: ReactNode };
type State = { hasError: boolean };

/**
 * Scoped boundary around the screen stack — expo-router's own root
 * ErrorBoundary (app/_layout.tsx) still exists as the last line of
 * defense, but it wraps the ENTIRE app including auth/redirect logic, so
 * a render-time throw in any single screen used to blank everything.
 * This one sits just inside the Stack: a crash on one screen shows a
 * recoverable "something went wrong" state with a reset button, while
 * auth state, the query client, and navigation chrome outside it stay
 * intact — resetting just remounts the Stack instead of the whole app.
 *
 * Only catches render-phase throws (React's contract for error
 * boundaries) — errors in event handlers, timers, or async callbacks
 * still need their own try/catch at the source.
 */
export class ScreenErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("ScreenErrorBoundary caught:", error);
  }

  reset = () => this.setState({ hasError: false });

  render() {
    if (this.state.hasError) {
      return (
        <SafeAreaView style={styles.safe}>
          <View style={styles.center}>
            <ErrorState
              title="Something went wrong"
              description="This screen ran into an unexpected error. Try again, or go back and reopen it."
              onRetry={this.reset}
            />
          </View>
        </SafeAreaView>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  center: { flex: 1, justifyContent: "center" },
});
