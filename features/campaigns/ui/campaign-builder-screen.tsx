import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
  TextInput,
  Image,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { MediaPickerSheet } from "@/features/media/ui/media-picker-sheet";
import { Feather } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { Colors } from "@/shared/constants/colors";
import { HeaderWash } from "@/shared/ui/header-wash";
import { useContentWidth } from "@/shared/ui/content-container";
import { WashHeader } from "@/shared/ui/wash-header";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { TopCropImage } from "@/shared/ui/top-crop-image";
import { useStoreScope } from "@/shared/providers/store-scope-provider";
import {
  useGetCampaign,
  useCreateCampaign,
  useUpdateCampaign,
  useSendCampaign,
  useSendTestCampaign,
  useAudienceCount,
} from "../hooks/use-campaigns";
import { useCampaignImageUpload } from "../hooks/use-campaign-image-upload";
import type {
  CampaignAudienceType,
  CampaignBlock,
  CampaignBlockWidth,
  CampaignTemplateType,
} from "../types/campaign.type";
import { getApiErrorMessage } from "@/shared/api/get-api-error-message";

const TOTAL_STEPS = 5;

const STEP_TITLES = [
  { title: "Choose a template", sub: "Pick the type of campaign you want to send." },
  { title: "Write your content", sub: "Add a subject, preview text and image blocks." },
  { title: "Preview", sub: "A rough approximation of how your email will look." },
  { title: "Choose your audience", sub: "Who should receive this campaign?" },
  { title: "Review & send", sub: "Send a test, then send to your audience." },
];

const TEMPLATES: {
  value: CampaignTemplateType;
  label: string;
  description: string;
  icon: keyof typeof Feather.glyphMap;
  disabled: boolean;
}[] = [
  {
    value: "newsletter",
    label: "Newsletter",
    description: "A general update or announcement to your audience.",
    icon: "book-open",
    disabled: false,
  },
  {
    value: "new_arrival",
    label: "New Arrival",
    description: "Announce a new product to your customers.",
    icon: "zap",
    disabled: true,
  },
  {
    value: "promotion",
    label: "Promotion",
    description: "Promote a sale or discount.",
    icon: "tag",
    disabled: true,
  },
];

const AUDIENCES: {
  value: CampaignAudienceType;
  label: string;
  description: string;
}[] = [
  { value: "all", label: "All contacts", description: "Everyone in your audience." },
  { value: "customers", label: "Customers", description: "People who've made a purchase." },
  { value: "subscribers", label: "Subscribers", description: "People who opted into emails." },
];

function StepIndicator({ step }: { step: number }) {
  return (
    <View style={styles.stepRow}>
      {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.stepDot,
            i < step - 1 && styles.stepDotDone,
            i === step - 1 && styles.stepDotActive,
          ]}
        />
      ))}
      <Text style={styles.stepText}>
        Step {step} of {TOTAL_STEPS}
      </Text>
    </View>
  );
}

function makeBlockKey() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

type EditableBlock = CampaignBlock & { key: string };

export function CampaignBuilderScreen({ id }: { id?: string }) {
  const contentWidth = useContentWidth();
  const { activeStoreId } = useStoreScope();
  const isEditing = Boolean(id);

  const { data: existing, isLoading: loadingExisting } = useGetCampaign(id);
  const createMutation = useCreateCampaign();
  const updateMutation = useUpdateCampaign();
  const sendMutation = useSendCampaign();
  const testMutation = useSendTestCampaign();
  const { uploadImage, uploading } = useCampaignImageUpload();

  const [step, setStep] = useState(1);
  const [campaignId, setCampaignId] = useState<string | undefined>(id);
  const [templateType, setTemplateType] = useState<CampaignTemplateType>("newsletter");
  const [subject, setSubject] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [blocks, setBlocks] = useState<EditableBlock[]>([]);
  const [audienceType, setAudienceType] = useState<CampaignAudienceType>("all");
  const [testEmail, setTestEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: audienceCount } = useAudienceCount(activeStoreId, audienceType);

  useEffect(() => {
    if (!existing) return;
    setCampaignId(existing.id);
    setTemplateType(existing.templateType);
    setSubject(existing.subject ?? "");
    setPreviewText(existing.previewText ?? "");
    setAudienceType(existing.audienceType ?? "all");
    if (existing.contentJson) {
      try {
        const parsed = JSON.parse(existing.contentJson) as {
          blocks: CampaignBlock[];
        };
        setBlocks(
          (parsed.blocks ?? []).map((b) => ({ ...b, key: makeBlockKey() })),
        );
      } catch {
        setBlocks([]);
      }
    }
  }, [existing]);

  const buildContentJson = () =>
    JSON.stringify({
      blocks: blocks.map(({ key, ...rest }) => rest),
    });

  const saveCampaign = async (): Promise<string | null> => {
    setError(null);
    const payload = {
      storeId: activeStoreId ?? "",
      templateType,
      audienceType,
      subject: subject.trim(),
      previewText: previewText.trim() || null,
      contentJson: buildContentJson(),
    };

    try {
      if (campaignId) {
        const updated = await updateMutation.mutateAsync({
          id: campaignId,
          payload: {
            templateType: payload.templateType,
            audienceType: payload.audienceType,
            subject: payload.subject,
            previewText: payload.previewText,
            contentJson: payload.contentJson,
          },
        });
        return updated.id;
      }
      const created = await createMutation.mutateAsync(payload);
      setCampaignId(created.id);
      return created.id;
    } catch (e: any) {
      setError(
        getApiErrorMessage(e) ?? "Could not save campaign — please try again.",
      );
      return null;
    }
  };

  const handleSaveDraft = async () => {
    setSaving(true);
    const savedId = await saveCampaign();
    setSaving(false);
    if (savedId) {
      router.replace("/(screens)/campaigns" as any);
    }
  };

  const next = async () => {
    if (step === 2) {
      if (!subject.trim()) {
        setError("Subject is required");
        return;
      }
    }
    setError(null);
    setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  };

  const back = () => setStep((s) => Math.max(s - 1, 1));

  const [imageBlockPickerOpen, setImageBlockPickerOpen] = useState(false);

  const handleAddImageBlock = () => setImageBlockPickerOpen(true);

  const addImageBlockFromLibrary = (items: { url: string }[]) => {
    const url = items[0]?.url;
    if (!url) return;
    setBlocks((prev) => [
      ...prev,
      {
        key: makeBlockKey(),
        imageUrl: url,
        linkUrl: "",
        width: "full",
      },
    ]);
  };

  // Legacy direct-picker path kept for reference; the sheet's "From phone"
  // now covers device uploads.
  const handleAddImageBlockLegacy = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: false,
      quality: 0.85,
    });

    if (result.canceled || !result.assets?.[0]) return;

    try {
      const uploaded = await uploadImage(result.assets[0].uri);
      setBlocks((prev) => [
        ...prev,
        {
          key: makeBlockKey(),
          imageUrl: uploaded.url,
          linkUrl: "",
          width: "full",
        },
      ]);
    } catch (e: any) {
      Alert.alert("Upload failed", getApiErrorMessage(e) ?? "Could not upload image");
    }
  };

  const updateBlock = (key: string, patch: Partial<CampaignBlock>) => {
    setBlocks((prev) =>
      prev.map((b) => (b.key === key ? { ...b, ...patch } : b)),
    );
  };

  const removeBlock = (key: string) => {
    setBlocks((prev) => prev.filter((b) => b.key !== key));
  };

  const moveBlock = (key: string, direction: -1 | 1) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.key === key);
      if (idx < 0) return prev;
      const newIdx = idx + direction;
      if (newIdx < 0 || newIdx >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[newIdx]] = [copy[newIdx], copy[idx]];
      return copy;
    });
  };

  const handleSendTest = async () => {
    if (!testEmail.trim()) {
      Alert.alert("Enter an email", "Please enter a test email address.");
      return;
    }
    setError(null);
    const savedId = campaignId ?? (await saveCampaign());
    if (!savedId) return;
    try {
      const res = await testMutation.mutateAsync({
        id: savedId,
        toEmail: testEmail.trim(),
      });
      Alert.alert("Test sent", `Sent to ${res.sentTo}`);
    } catch (e: any) {
      Alert.alert(
        "Failed to send test",
        getApiErrorMessage(e) ?? "Something went wrong — please try again.",
      );
    }
  };

  const handleSend = async () => {
    setError(null);
    const savedId = campaignId ?? (await saveCampaign());
    if (!savedId) return;

    const count = audienceCount ?? 0;

    Alert.alert(
      "Send campaign?",
      `This will send to ${count} recipients and use ${count} credits. Continue?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send",
          style: "default",
          onPress: async () => {
            try {
              const res = await sendMutation.mutateAsync(savedId);
              Alert.alert(
                "Campaign sent",
                `Sent to ${res.sentCount} recipients.`,
                [
                  {
                    text: "OK",
                    onPress: () => router.replace("/(screens)/campaigns" as any),
                  },
                ],
              );
            } catch (e: any) {
              Alert.alert(
                "Failed to send",
                getApiErrorMessage(e) ?? "Something went wrong — please try again.",
              );
            }
          },
        },
      ],
    );
  };

  if (isEditing && loadingExisting) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <HeaderWash />
        {/* Capped column: title bar + content share one width; wash stays full-bleed */}
        <View style={[styles.contentColumn, contentWidth]}>
        <WashHeader title="Edit Campaign" />
        <View style={styles.loadingBox}>
          <ActivityIndicator color={Colors.primary} />
        </View>
        </View>
      </SafeAreaView>
    );
  }

  const { title, sub } = STEP_TITLES[step - 1];
  const isSubmitting =
    createMutation.isPending || updateMutation.isPending || saving;
  const showSaveDraft = step >= 2 && !sendMutation.isPending;

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <HeaderWash />
      <WashHeader
        title={isEditing ? "Edit Campaign" : "New Campaign"}
        onBack={() =>
          router.canGoBack()
            ? router.back()
            : router.replace("/(screens)/campaigns" as any)
        }
        right={
          showSaveDraft ? (
            <Pressable
              onPress={handleSaveDraft}
              hitSlop={8}
              disabled={isSubmitting}
              style={styles.roundBackBtn}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={Colors.primary} />
              ) : (
                <Feather name="save" size={18} color={Colors.foreground} />
              )}
            </Pressable>
          ) : undefined
        }
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <StepIndicator step={step} />

        <View style={styles.stepHeader}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{sub}</Text>
        </View>

        {/* Step 1: Template */}
        {step === 1 && (
          <View style={styles.form}>
            {TEMPLATES.map((t) => {
              const selected = templateType === t.value;
              return (
                <Pressable
                  key={t.value}
                  style={[
                    styles.templateCard,
                    selected && styles.templateCardSelected,
                    t.disabled && styles.templateCardDisabled,
                  ]}
                  disabled={t.disabled}
                  onPress={() => setTemplateType(t.value)}
                >
                  <View style={styles.templateIconWrap}>
                    <Feather
                      name={t.icon}
                      size={20}
                      color={t.disabled ? Colors.placeholder : Colors.primary}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[
                        styles.templateLabel,
                        t.disabled && styles.templateLabelDisabled,
                      ]}
                    >
                      {t.label}
                    </Text>
                    <Text style={styles.templateDescription}>
                      {t.description}
                    </Text>
                  </View>
                  {t.disabled ? (
                    <View style={styles.comingSoonBadge}>
                      <Text style={styles.comingSoonText}>Coming soon</Text>
                    </View>
                  ) : selected ? (
                    <Feather
                      name="check-circle"
                      size={22}
                      color={Colors.primary}
                    />
                  ) : null}
                </Pressable>
              );
            })}

            <Button onPress={next}>Continue</Button>
          </View>
        )}

        {/* Step 2: Content */}
        {step === 2 && (
          <View style={styles.form}>
            <Input
              label="Subject"
              required
              placeholder="e.g. Check out what's new this week"
              value={subject}
              onChangeText={setSubject}
            />
            <Input
              label="Preview text"
              placeholder="Shown in the inbox preview (optional)"
              value={previewText}
              onChangeText={setPreviewText}
            />

            <View style={styles.blocksSection}>
              <Text style={styles.label}>Image blocks</Text>
              {blocks.length === 0 && (
                <Text style={styles.helperText}>
                  Add at least one image block to build your email.
                </Text>
              )}

              {blocks.map((block, i) => (
                <View key={block.key} style={styles.blockCard}>
                  <TopCropImage source={{ uri: block.imageUrl }} height={140} />

                  <View style={styles.blockControls}>
                    <View style={styles.widthToggle}>
                      {(["full", "half"] as CampaignBlockWidth[]).map((w) => (
                        <Pressable
                          key={w}
                          style={[
                            styles.widthOption,
                            block.width === w && styles.widthOptionActive,
                          ]}
                          onPress={() => updateBlock(block.key, { width: w })}
                        >
                          <Text
                            style={[
                              styles.widthOptionText,
                              block.width === w && styles.widthOptionTextActive,
                            ]}
                          >
                            {w === "full" ? "Full width" : "Half width"}
                          </Text>
                        </Pressable>
                      ))}
                    </View>

                    <TextInput
                      style={styles.linkInput}
                      placeholder="Link URL (optional)"
                      placeholderTextColor={Colors.placeholder}
                      value={block.linkUrl ?? ""}
                      onChangeText={(v) =>
                        updateBlock(block.key, { linkUrl: v })
                      }
                      autoCapitalize="none"
                      autoCorrect={false}
                    />

                    <View style={styles.blockActions}>
                      <Pressable
                        style={styles.blockActionBtn}
                        disabled={i === 0}
                        onPress={() => moveBlock(block.key, -1)}
                      >
                        <Feather
                          name="chevron-up"
                          size={16}
                          color={i === 0 ? Colors.subtle : Colors.foreground}
                        />
                      </Pressable>
                      <Pressable
                        style={styles.blockActionBtn}
                        disabled={i === blocks.length - 1}
                        onPress={() => moveBlock(block.key, 1)}
                      >
                        <Feather
                          name="chevron-down"
                          size={16}
                          color={
                            i === blocks.length - 1
                              ? Colors.subtle
                              : Colors.foreground
                          }
                        />
                      </Pressable>
                      <Pressable
                        style={styles.blockActionBtn}
                        onPress={() => removeBlock(block.key)}
                      >
                        <Feather
                          name="trash-2"
                          size={16}
                          color={Colors.error}
                        />
                      </Pressable>
                    </View>
                  </View>
                </View>
              ))}

              <Pressable
                style={styles.addBlockBtn}
                onPress={handleAddImageBlock}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator color={Colors.primary} size="small" />
                ) : (
                  <>
                    <Feather name="image" size={18} color={Colors.primary} />
                    <Text style={styles.addBlockText}>Add image block</Text>
                  </>
                )}
              </Pressable>
            </View>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <View style={styles.stageActions}>
              <Button variant="outline" onPress={back} style={styles.backStageBtn}>
                Back
              </Button>
              <Button onPress={next} style={styles.submitBtn}>
                Continue
              </Button>
            </View>
          </View>
        )}

        {/* Step 3: Preview */}
        {step === 3 && (
          <View style={styles.form}>
            <View style={styles.previewCard}>
              <Text style={styles.previewSubject}>{subject || "(No subject)"}</Text>
              {previewText ? (
                <Text style={styles.previewPreviewText}>{previewText}</Text>
              ) : null}

              <View style={styles.previewBlocksRow}>
                {blocks.length === 0 && (
                  <Text style={styles.helperText}>No content blocks added yet.</Text>
                )}
                {blocks.map((block) => (
                  <View
                    key={block.key}
                    style={
                      block.width === "half"
                        ? styles.previewBlockHalf
                        : styles.previewBlockFull
                    }
                  >
                    <TopCropImage
                      source={{ uri: block.imageUrl }}
                      height={130}
                      borderRadius={8}
                    />
                    {block.linkUrl ? (
                      <Text style={styles.previewLink} numberOfLines={1}>
                        {block.linkUrl}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>
            </View>

            <View style={styles.stageActions}>
              <Button variant="outline" onPress={back} style={styles.backStageBtn}>
                Back
              </Button>
              <Button onPress={next} style={styles.submitBtn}>
                Continue
              </Button>
            </View>
          </View>
        )}

        {/* Step 4: Audience */}
        {step === 4 && (
          <View style={styles.form}>
            {AUDIENCES.map((a) => {
              const selected = audienceType === a.value;
              return (
                <Pressable
                  key={a.value}
                  style={[
                    styles.audienceCard,
                    selected && styles.templateCardSelected,
                  ]}
                  onPress={() => setAudienceType(a.value)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.templateLabel}>{a.label}</Text>
                    <Text style={styles.templateDescription}>
                      {a.description}
                    </Text>
                  </View>
                  {selected && (
                    <Feather
                      name="check-circle"
                      size={22}
                      color={Colors.primary}
                    />
                  )}
                </Pressable>
              );
            })}

            <View style={styles.audienceCountBox}>
              <Text style={styles.audienceCountLabel}>Estimated recipients</Text>
              <Text style={styles.audienceCountValue}>
                {audienceCount ?? "—"}
              </Text>
            </View>

            <View style={styles.stageActions}>
              <Button variant="outline" onPress={back} style={styles.backStageBtn}>
                Back
              </Button>
              <Button onPress={next} style={styles.submitBtn}>
                Continue
              </Button>
            </View>
          </View>
        )}

        {/* Step 5: Send */}
        {step === 5 && (
          <View style={styles.form}>
            <View style={styles.summaryCard}>
              <SummaryRow label="Template" value={TEMPLATE_LABEL(templateType)} />
              <SummaryRow label="Subject" value={subject || "—"} />
              <SummaryRow label="Audience" value={AUDIENCE_LABEL(audienceType)} />
              <SummaryRow
                label="Recipients"
                value={String(audienceCount ?? 0)}
              />
              <SummaryRow
                label="Credits needed"
                value={String(audienceCount ?? 0)}
              />
            </View>

            <View style={styles.testSection}>
              <Text style={styles.label}>Send a test email</Text>
              <View style={styles.testRow}>
                <TextInput
                  style={styles.testInput}
                  placeholder="you@example.com"
                  placeholderTextColor={Colors.placeholder}
                  value={testEmail}
                  onChangeText={setTestEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                />
                <Pressable
                  style={styles.testBtn}
                  onPress={handleSendTest}
                  disabled={testMutation.isPending}
                >
                  {testMutation.isPending ? (
                    <ActivityIndicator color={Colors.primary} size="small" />
                  ) : (
                    <Text style={styles.testBtnText}>Send test</Text>
                  )}
                </Pressable>
              </View>
            </View>

            {error && <Text style={styles.errorText}>{error}</Text>}

            <View style={styles.stageActions}>
              <Button variant="outline" onPress={back} style={styles.backStageBtn}>
                Back
              </Button>
              <Button
                onPress={handleSend}
                disabled={sendMutation.isPending || isSubmitting}
                style={styles.submitBtn}
              >
                {sendMutation.isPending ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  `Send to ${audienceCount ?? 0} recipients`
                )}
              </Button>
            </View>
          </View>
        )}
      </ScrollView>
      </KeyboardAvoidingView>

      <MediaPickerSheet
        open={imageBlockPickerOpen}
        onClose={() => setImageBlockPickerOpen(false)}
        onSelect={addImageBlockFromLibrary}
        title="Campaign image"
      />
    </SafeAreaView>
  );
}

function TEMPLATE_LABEL(t: CampaignTemplateType) {
  return { newsletter: "Newsletter", new_arrival: "New Arrival", promotion: "Promotion" }[t];
}
function AUDIENCE_LABEL(a: CampaignAudienceType) {
  return { all: "All contacts", customers: "Customers", subscribers: "Subscribers" }[a];
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contentColumn: { flex: 1 },
  safe: { flex: 1, backgroundColor: Colors.background },
  loadingBox: { flex: 1, alignItems: "center", justifyContent: "center" },
  roundBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 20,
  },
  stepDot: {
    width: 16,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  stepDotDone: { backgroundColor: Colors.primary, width: 24 },
  stepDotActive: { backgroundColor: Colors.primary, width: 32 },
  stepText: { marginLeft: 4, fontSize: 12, color: Colors.foregroundMuted },
  stepHeader: { marginBottom: 20, gap: 4 },
  title: { fontSize: 20, fontWeight: "600", color: Colors.foreground },
  subtitle: { fontSize: 13, color: Colors.foregroundMuted },
  form: { gap: 16 },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: Colors.foreground,
    marginBottom: 2,
  },
  helperText: { fontSize: 12, color: Colors.placeholder },
  errorText: { fontSize: 13, color: Colors.error },

  templateCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 14,
    backgroundColor: Colors.card,
  },
  templateCardSelected: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  templateCardDisabled: { opacity: 0.55 },
  templateIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  templateLabel: { fontSize: 14, fontWeight: "600", color: Colors.foreground },
  templateLabelDisabled: { color: Colors.placeholder },
  templateDescription: { fontSize: 12, color: Colors.foregroundMuted, marginTop: 2 },
  comingSoonBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: Colors.muted,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  comingSoonText: { fontSize: 10, fontWeight: "600", color: Colors.placeholder },

  blocksSection: { gap: 10 },
  blockCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: Colors.card,
  },
  blockControls: { padding: 10, gap: 8 },
  widthToggle: {
    flexDirection: "row",
    gap: 8,
  },
  widthOption: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
  },
  widthOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryLight,
  },
  widthOptionText: { fontSize: 12, fontWeight: "600", color: Colors.foregroundMuted },
  widthOptionTextActive: { color: Colors.primary },
  linkInput: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 8,
    paddingHorizontal: 10,
    height: 38,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  blockActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 6,
  },
  blockActionBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  addBlockBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 14,
  },
  addBlockText: { fontSize: 13, fontWeight: "600", color: Colors.primary },

  previewCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    backgroundColor: Colors.card,
    gap: 10,
  },
  previewSubject: { fontSize: 16, fontWeight: "600", color: Colors.foreground },
  previewPreviewText: { fontSize: 12, color: Colors.foregroundMuted },
  previewBlocksRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  previewBlockFull: { width: "100%", gap: 4 },
  previewBlockHalf: { width: "48%", gap: 4 },
  previewLink: { fontSize: 11, color: Colors.info },

  audienceCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 14,
    backgroundColor: Colors.card,
  },
  audienceCountBox: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 14,
    backgroundColor: Colors.muted,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  audienceCountLabel: { fontSize: 13, color: Colors.foregroundMuted },
  audienceCountValue: { fontSize: 18, fontWeight: "600", color: Colors.foreground },

  summaryCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    padding: 16,
    backgroundColor: Colors.card,
    gap: 10,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryLabel: { fontSize: 13, color: Colors.foregroundMuted },
  summaryValue: { fontSize: 14, fontWeight: "600", color: Colors.foreground },

  testSection: { gap: 8 },
  testRow: { flexDirection: "row", gap: 8 },
  testInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 14,
    color: Colors.foreground,
    backgroundColor: Colors.background,
  },
  testBtn: {
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  testBtnText: { fontSize: 13, fontWeight: "600", color: Colors.primary },

  stageActions: { flexDirection: "row", gap: 12 },
  backStageBtn: { flex: 1 },
  submitBtn: { flex: 2 },
});
