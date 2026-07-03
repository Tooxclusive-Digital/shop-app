import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { ScreenHeader } from "@/shared/ui/screen-header";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { useGetCompany, useUpdateBillingEmail } from "../hooks/use-business";

type InfoRowProps = {
  icon: React.ComponentProps<typeof Ionicons>["name"];
  label: string;
  value: string;
};

function InfoRow({ icon, label, value }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIconWrap}>
        <Ionicons name={icon} size={16} color={Colors.placeholder} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

export function BusinessScreen() {
  const { data: company, isLoading } = useGetCompany();
  const updateMutation = useUpdateBillingEmail();

  const [editingEmail, setEditingEmail] = useState(false);
  const [billingEmail, setBillingEmail] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (company) setBillingEmail(company.billingEmail ?? "");
  }, [company]);

  const handleSaveEmail = async () => {
    if (billingEmail && !billingEmail.includes("@")) {
      setError("Enter a valid email");
      return;
    }
    setError(null);
    try {
      await updateMutation.mutateAsync(billingEmail.trim());
      setEditingEmail(false);
    } catch (e: any) {
      setError(e?.response?.data?.message ?? e?.message ?? "Failed to update");
    }
  };

  const handleCancelEmail = () => {
    setBillingEmail(company?.billingEmail ?? "");
    setEditingEmail(false);
    setError(null);
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Business Details" />
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <SkeletonDetailCard rows={4} />
          <SkeletonDetailCard rows={3} />
          <SkeletonDetailCard rows={2} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  const planLabel = company?.plan
    ? company.plan.charAt(0).toUpperCase() + company.plan.slice(1)
    : "—";

  const trialBanner =
    company?.trialEndsAt && new Date(company.trialEndsAt) > new Date();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={styles.flex}
    >
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <ScreenHeader title="Business Details" />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Trial banner */}
          {trialBanner && (
            <View style={styles.trialBanner}>
              <Ionicons name="time-outline" size={16} color="#b45309" />
              <Text style={styles.trialText}>
                Trial ends{" "}
                {new Date(company!.trialEndsAt!).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </Text>
            </View>
          )}

          {/* Identity */}
          <SectionCard title="Company">
            <InfoRow
              icon="business-outline"
              label="Company name"
              value={company?.name ?? "—"}
            />
            <View style={styles.divider} />
            <InfoRow
              icon="link-outline"
              label="Slug"
              value={company?.slug ?? "—"}
            />
            {company?.legalName ? (
              <>
                <View style={styles.divider} />
                <InfoRow
                  icon="document-text-outline"
                  label="Legal name"
                  value={company.legalName}
                />
              </>
            ) : null}
            {company?.country ? (
              <>
                <View style={styles.divider} />
                <InfoRow
                  icon="flag-outline"
                  label="Country"
                  value={company.country}
                />
              </>
            ) : null}
            {company?.vatNumber ? (
              <>
                <View style={styles.divider} />
                <InfoRow
                  icon="receipt-outline"
                  label="VAT / Tax number"
                  value={company.vatNumber}
                />
              </>
            ) : null}
          </SectionCard>

          {/* Localisation */}
          <SectionCard title="Localisation">
            <InfoRow
              icon="cash-outline"
              label="Currency"
              value={company?.defaultCurrency ?? "—"}
            />
            <View style={styles.divider} />
            <InfoRow
              icon="time-outline"
              label="Timezone"
              value={company?.timezone ?? "—"}
            />
            <View style={styles.divider} />
            <InfoRow
              icon="language-outline"
              label="Locale"
              value={company?.defaultLocale ?? "—"}
            />
          </SectionCard>

          {/* Billing */}
          <SectionCard title="Billing">
            <View style={styles.infoRow}>
              <View style={styles.infoIconWrap}>
                <Ionicons
                  name="card-outline"
                  size={16}
                  color={Colors.placeholder}
                />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Plan</Text>
                <Text style={styles.infoValue}>{planLabel}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            {/* Billing email — editable */}
            <View style={styles.infoRow}>
              <View style={styles.infoIconWrap}>
                <Ionicons
                  name="mail-outline"
                  size={16}
                  color={Colors.placeholder}
                />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Billing email</Text>
                {editingEmail ? (
                  <View style={styles.emailEditRow}>
                    <TextInput
                      style={styles.emailInput}
                      value={billingEmail}
                      onChangeText={(t) => {
                        setBillingEmail(t);
                        setError(null);
                      }}
                      placeholder="billing@company.com"
                      placeholderTextColor={Colors.placeholder}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoFocus
                    />
                    <View style={styles.emailActions}>
                      <Pressable
                        onPress={handleCancelEmail}
                        style={styles.emailCancelBtn}
                      >
                        <Text style={styles.emailCancelText}>Cancel</Text>
                      </Pressable>
                      <Pressable
                        onPress={handleSaveEmail}
                        style={({ pressed }) => [
                          styles.emailSaveBtn,
                          pressed && { opacity: 0.8 },
                        ]}
                        disabled={updateMutation.isPending}
                      >
                        {updateMutation.isPending ? (
                          <ActivityIndicator size="small" color="#fff" />
                        ) : (
                          <Text style={styles.emailSaveText}>Save</Text>
                        )}
                      </Pressable>
                    </View>
                    {error && <Text style={styles.errorText}>{error}</Text>}
                  </View>
                ) : (
                  <View style={styles.emailViewRow}>
                    <Text style={styles.infoValue}>
                      {company?.billingEmail || "Not set"}
                    </Text>
                    <Pressable
                      onPress={() => setEditingEmail(true)}
                      style={styles.editEmailBtn}
                    >
                      <Ionicons
                        name="create-outline"
                        size={14}
                        color={Colors.primary}
                      />
                      <Text style={styles.editEmailText}>Edit</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            </View>
          </SectionCard>

          <View style={styles.note}>
            <Ionicons
              name="information-circle-outline"
              size={14}
              color={Colors.placeholder}
            />
            <Text style={styles.noteText}>
              To change your plan, currency, timezone or slug, visit the web
              dashboard under Settings → Business Details.
            </Text>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },

  trialBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fef3c7",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fcd34d",
  },
  trialText: { fontSize: 13, fontWeight: "600", color: "#b45309", flex: 1 },

  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 0,
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: Colors.placeholder,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderFaint,
    marginLeft: 44,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 10,
    gap: 12,
  },
  infoIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  infoContent: { flex: 1, gap: 2 },
  infoLabel: { fontSize: 11, color: Colors.placeholder, fontWeight: "500" },
  infoValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },

  emailViewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  editEmailBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: Colors.primaryLight,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  editEmailText: { fontSize: 11, fontWeight: "600", color: Colors.primary },

  emailEditRow: { gap: 8 },
  emailInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  emailActions: { flexDirection: "row", gap: 8 },
  emailCancelBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.card,
  },
  emailCancelText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.foreground,
  },
  emailSaveBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.primary,
  },
  emailSaveText: { fontSize: 13, fontWeight: "600", color: "#fff" },
  errorText: { fontSize: 12, color: Colors.error },

  note: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    backgroundColor: Colors.muted,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  noteText: {
    fontSize: 12,
    color: Colors.placeholder,
    flex: 1,
    lineHeight: 18,
  },
});
