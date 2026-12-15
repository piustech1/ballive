import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Colors from '../../theme/colors';

interface Props {
  children: React.ReactNode;
  /** Remounts the boundary (clearing any caught error) whenever this changes. */
  resetKey?: string;
}

interface State {
  hasError: boolean;
}

/**
 * Nothing in the TV app previously caught a render-time error anywhere in the tree — one
 * uncaught exception in any single screen (a malformed match object, an edge case in an
 * artwork resolver, anything) tore down the whole React tree with no fallback, which on a
 * release build reads as the app silently going blank or bouncing back/closing entirely.
 * Confirmed on-device: this is what "the TV app crashes" looked like from a real one-screen bug.
 * Wrapping each tab/detail screen here means a crash in one screen no longer takes the rest of
 * the app, including the global D-pad key listener and nav stack, down with it.
 */
export class TVErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown, errorInfo: { componentStack: string }) {
    console.error('[TVErrorBoundary] caught render error:', error, errorInfo.componentStack);
  }

  componentDidUpdate(prevProps: Props) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.root}>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.subtitle}>Press BACK to return to Home</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default TVErrorBoundary;
