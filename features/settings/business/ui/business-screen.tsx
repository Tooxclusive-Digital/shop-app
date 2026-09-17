import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useEffect } from "react";
import { Feather } from "@expo/vector-icons";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { PermissionScreenGate } from "@/shared/ui/permission-screen-gate";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { SkeletonDetailCard } from "@/shared/ui/skeleton";
import { useGetCompany, useUpdateBillingEmail } from "../hooks/use-business";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { KeyboardAwareScrollView } from "@/shared/ui/keyboard-aware-scroll-view";

type InfoRowProps = {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  value: string;
};

function InfoRow({ icon, label, value }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIconWrap}>
        <Feather name={icon} size={16} color={Colors.placeholder} />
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

function BusinessScreenInner() {
  const contentWidth = useContentWidth();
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
      setError(getApiErrorMessage(e) ?? "Could not update — please try again.");
    }
  };

  const handleCancelEmail = () => {
    setBillingEmail(company?.billingEmail ?? "");
    setEditingEmail(false);
    setError(null);
  };

  const planLabel = company?.plan
    ? company.plan.charAt(0).toUpperCase() + company.plan.slice(1)
    : "—";

  const trialBanner =
    company?.trialEndsAt && new Date(company.trialEndsAt) > new Date();

  return (
    <KeyboardAvoidingView
      behavior="padding"
      style={styles.flex}
    >
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Business Details" />


        {isLoading ? (
          <KeyboardAwareScrollView contentContainerStyle={styles.scrollContent}>
            <SkeletonDetailCard rows={4} />
            <SkeletonDetailCard rows={3} />
            <SkeletonDetailCard rows={2} />
          </KeyboardAwareScrollView>
        ) : (
        <KeyboardAwareScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Trial banner */}
          {trialBanner && (
            <View style={styles.trialBanner}>
              <Feather name="clock" size={16} color="#b45309" />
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
              icon="briefcase"
              label="Company name"
              value={company?.name ?? "—"}
            />
            <View style={styles.divider} />
            <InfoRow
              icon="link"
              label="Website address name"
              value={company?.slug ?? "—"}
            />
            {company?.legalName ? (
              <>
                <View style={styles.divider} />
                <InfoRow
                  icon="file-text"
                  label="Legal name"
                  value={company.legalName}
                />
              </>
            ) : null}
            {company?.country ? (
              <>
                <View style={styles.divider} />
                <InfoRow
                  icon="flag"
                  label="Country"
                  value={company.country}
                />
              </>
            ) : null}
            {company?.vatNumber ? (
              <>
                <View style={styles.divider} />
                <InfoRow
                  icon="file-text"
                  label="VAT / Tax number"
                  value={company.vatNumber}
                />
              </>
            ) : null}
          </SectionCard>

          {/* Localisation */}
          <SectionCard title="Localisation">
            <InfoRow
              icon="credit-card"
              label="Currency"
              value={company?.defaultCurrency ?? "—"}
            />
            <View style={styles.divider} />
            <InfoRow
              icon="clock"
              label="Timezone"
              value={company?.timezone ?? "—"}
            />
            <View style={styles.divider} />
            <InfoRow
              icon="globe"
              label="Locale"
              value={company?.defaultLocale ?? "—"}
            />
          </SectionCard>

          {/* Billing */}
          <SectionCard title="Billing">
            <View style={styles.infoRow}>
              <View style={styles.infoIconWrap}>
                <Feather
                  name="credit-card"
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
                <Feather
                  name="mail"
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
                      <Feather
                        name="edit-2"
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
            <Feather
              name="info"
              size={14}
              color={Colors.placeholder}
            />
            <Text style={styles.noteText}>
              To change your plan, currency, timezone or slug, visit the web
              dashboard under Settings → Business Details.
            </Text>
          </View>

          <View style={{ height: 40 }} />
        </KeyboardAwareScrollView>
        )}
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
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
    fontWeight: "600",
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
    fontSize: 14,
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

export function BusinessScreen() {
  return (
    <PermissionScreenGate anyOf={["stores.read"]} name="Business Details">
      <BusinessScreenInner />
    </PermissionScreenGate>
  );
}
