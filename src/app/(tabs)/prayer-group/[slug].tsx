import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import { AppScreen } from '../../../components/AppScreen';
import { AppText } from '../../../components/AppText';
import { SignInRequiredModal } from '../../../components/SignInRequiredModal';
import { decodePrayerGroupSlug } from '../../../constants/prayerGroupSlug';
import {
  getPrayerGroupDisplayLabel,
  isPersonalPrayerGroup,
  normalizePrayerGroups,
} from '../../../logic/prayerRequestGroups';
import { useAppTheme } from '../../../hooks/useAppTheme';
import { useAppStore } from '../../../hooks/useAppStore';
import { createInvitePayload, sendInviteEmail } from '../../../invites/inviteService';
import type {
  GroupMember,
  GroupMemberPermissions,
  PrayerListItem,
} from '../../../types';

function paramSlug(raw: string | string[] | undefined): string {
  if (raw == null) {
    return '';
  }
  return Array.isArray(raw) ? raw[0] : raw;
}

function praiseSubtitle(item: PrayerListItem): string {
  const praise = item.praiseReportText?.trim();
  if (praise) {
    return praise;
  }
  return item.requestDetails.trim() || '—';
}

/** Minimal shape check until server validates addresses. */
function looksLikeEmail(value: string): boolean {
  const s = value.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
}

function itemInPrayerGroup(item: PrayerListItem, key: string): boolean {
  const tags = normalizePrayerGroups(item.groups ?? []);
  if (tags.length === 0) {
    return isPersonalPrayerGroup(key);
  }
  return tags.includes(key);
}

function permissionSummary(
  p: GroupMemberPermissions,
  t: (key: string) => string
): string {
  const parts: string[] = [];
  if (p.canEditPrayerRequests) {
    parts.push(t('home.groupMemberSummaryEdit'));
  }
  if (p.canManageMembers) {
    parts.push(t('home.groupMemberSummaryManage'));
  }
  if (parts.length === 0) {
    return t('home.groupMemberSummaryNone');
  }
  return parts.join(' · ');
}

export default function PrayerGroupScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const theme = useAppTheme();
  const { slug: slugParam } = useLocalSearchParams<{ slug: string }>();
  const slug = paramSlug(slugParam);
  const groupKey = decodePrayerGroupSlug(slug);

  const prayerList = useAppStore((state) => state.prayerList);
  const userProfile = useAppStore((state) => state.userProfile);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);
  const groupMembers = useAppStore((state) => state.groupMembers);
  const addGroupMember = useAppStore((state) => state.addGroupMember);
  const updateGroupMember = useAppStore((state) => state.updateGroupMember);
  const removeGroupMember = useAppStore((state) => state.removeGroupMember);

  const [memberModalOpen, setMemberModalOpen] = useState(false);
  const [signInModalOpen, setSignInModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<GroupMember | null>(null);
  const [draftEmail, setDraftEmail] = useState('');
  const [draftPermEdit, setDraftPermEdit] = useState(false);
  const [draftPermManage, setDraftPermManage] = useState(false);

  const titleLabel = getPrayerGroupDisplayLabel(groupKey, t);
  const isPersonalGroup = isPersonalPrayerGroup(groupKey);

  useEffect(() => {
    if (!isAuthenticated && !isPersonalGroup) {
      setSignInModalOpen(true);
    } else {
      setSignInModalOpen(false);
    }
  }, [isAuthenticated, isPersonalGroup]);

  const roster = useMemo(() => {
    return groupMembers
      .filter((m) => m.groupKey === groupKey && m.email.trim().length > 0)
      .sort((a, b) =>
        a.email.localeCompare(b.email, undefined, { sensitivity: 'base' })
      );
  }, [groupMembers, groupKey]);

  const activeMembers = useMemo(() => {
    return prayerList
      .filter(
        (item) =>
          !item.isDeleted &&
          !item.isAnswered &&
          !item.isPublic &&
          itemInPrayerGroup(item, groupKey)
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [prayerList, groupKey]);

  const praiseMembers = useMemo(() => {
    return prayerList
      .filter(
        (item) =>
          !item.isDeleted &&
          item.isAnswered &&
          !item.isPublic &&
          itemInPrayerGroup(item, groupKey)
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [prayerList, groupKey]);

  const ink = theme.colors.text;
  const mutedInk = theme.colors.mutedText;
  const surface = theme.colors.surface;
  const brand = theme.colors.primary;
  const switchThumb = theme.mode === 'dark' ? theme.colors.text : theme.colors.background;

  const goBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const openAddMember = useCallback(() => {
    setEditingMember(null);
    setDraftEmail('');
    setDraftPermEdit(false);
    setDraftPermManage(false);
    setMemberModalOpen(true);
  }, []);

  const openEditMember = useCallback((member: GroupMember) => {
    setEditingMember(member);
    setDraftEmail(member.email);
    setDraftPermEdit(member.permissions.canEditPrayerRequests);
    setDraftPermManage(member.permissions.canManageMembers);
    setMemberModalOpen(true);
  }, []);

  const closeMemberModal = useCallback(() => {
    setMemberModalOpen(false);
    setEditingMember(null);
  }, []);

  const saveMember = useCallback(() => {
    const addr = draftEmail.trim();
    if (!looksLikeEmail(addr)) {
      return;
    }
    const permissions: GroupMemberPermissions = {
      canEditPrayerRequests: draftPermEdit,
      canManageMembers: draftPermManage,
    };
    if (editingMember) {
      updateGroupMember(editingMember.id, {
        email: addr,
        permissions,
      });
    } else {
      addGroupMember({ groupKey, email: addr, permissions });
      const invite = createInvitePayload({
        groupIdOrKey: groupKey,
        invitedEmail: addr,
        invitedByUserId: userProfile.id,
      });
      void sendInviteEmail(invite);
    }
    closeMemberModal();
  }, [
    addGroupMember,
    closeMemberModal,
    draftEmail,
    draftPermEdit,
    draftPermManage,
    editingMember,
    groupKey,
    updateGroupMember,
  ]);

  const confirmRemoveMember = useCallback(() => {
    if (!editingMember) {
      return;
    }
    const id = editingMember.id;
    Alert.alert(
      t('home.groupMemberRemoveTitle'),
      t('home.groupMemberRemoveMessage'),
      [
        { text: t('home.groupMemberCancel'), style: 'cancel' },
        {
          text: t('home.groupMemberRemoveConfirm'),
          style: 'destructive',
          onPress: () => {
            removeGroupMember(id);
            closeMemberModal();
          },
        },
      ]
    );
  }, [closeMemberModal, editingMember, removeGroupMember, t]);

  const emailLooksValid = looksLikeEmail(draftEmail);
  const canSaveMember = emailLooksValid;

  const renderPrayerRow = (item: PrayerListItem, subtitle: string) => (
    <Pressable
      key={item.id}
      accessibilityRole="button"
      accessibilityLabel={item.targetName}
      onPress={() => router.push(`/prayer-request/${item.id}`)}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: surface,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      <View style={styles.rowText}>
        <AppText baseSize={17} style={{ color: ink, fontWeight: '700' }} numberOfLines={1}>
          {item.targetName}
        </AppText>
        <AppText baseSize={14} style={{ color: mutedInk }} numberOfLines={2}>
          {subtitle}
        </AppText>
      </View>
      <AppText baseSize={22} style={{ color: theme.colors.primary }}>
        ›
      </AppText>
    </Pressable>
  );

  const renderMemberRow = (member: GroupMember) => (
    <Pressable
      key={member.id}
      accessibilityRole="button"
      accessibilityLabel={member.email}
      onPress={() => openEditMember(member)}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: surface,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      <View style={styles.rowText}>
        <AppText baseSize={17} style={{ color: ink, fontWeight: '700' }} numberOfLines={1}>
          {member.email}
        </AppText>
        <AppText baseSize={14} style={{ color: mutedInk }} numberOfLines={2}>
          {permissionSummary(member.permissions, t)}
        </AppText>
      </View>
      <AppText baseSize={22} style={{ color: theme.colors.primary }}>
        ›
      </AppText>
    </Pressable>
  );

  const modalTitle = editingMember
    ? t('home.groupMemberModalEditTitle')
    : t('home.groupMemberModalAddTitle');

  return (
    <AppScreen style={[styles.screen, { paddingHorizontal: 24 }]}>
      <View style={[styles.navRow, { paddingTop: Math.max(insets.top, 12) }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('ui.back')}
          hitSlop={12}
          onPress={goBack}
          style={({ pressed }) => [styles.backHit, { opacity: pressed ? 0.55 : 1 }]}
        >
          <AppText baseSize={17} tone="primary" style={styles.backChevron}>
            ‹
          </AppText>
          <AppText baseSize={17} tone="primary" style={styles.backLabel}>
            {t('ui.back')}
          </AppText>
        </Pressable>
      </View>

      <AppText baseSize={26} style={[styles.pageTitle, { color: ink }]} numberOfLines={2}>
        {titleLabel}
      </AppText>
      {isPersonalGroup ? (
        <AppText baseSize={14} style={[styles.personalGroupNote, { color: mutedInk }]}>
          {t('home.personalGroupMembersNote')}
        </AppText>
      ) : null}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.pageStack, { paddingBottom: 32 + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator
      >
        {!isPersonalGroup ? (
          <View style={styles.block}>
            <View style={styles.sectionHeaderRow}>
              <AppText baseSize={13} style={[styles.blockTitle, styles.blockTitleFlex, { color: ink }]}>
                {t('home.groupMembersSection').toUpperCase()}
              </AppText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.groupMembersAdd')}
                hitSlop={8}
                onPress={openAddMember}
                style={({ pressed }) => [{ opacity: pressed ? 0.65 : 1 }]}
              >
                <AppText baseSize={15} tone="primary" style={{ fontWeight: '600' }}>
                  {t('home.groupMembersAdd')}
                </AppText>
              </Pressable>
            </View>
            <View style={styles.listGap}>
              {roster.length === 0 ? (
                <AppText baseSize={15} style={{ color: mutedInk }}>
                  {t('home.groupMembersEmpty')}
                </AppText>
              ) : (
                roster.map((m) => renderMemberRow(m))
              )}
            </View>
          </View>
        ) : null}

        <View style={styles.block}>
          <AppText baseSize={13} style={[styles.blockTitle, { color: ink }]}>
            {t('home.sections.prayerRequest').toUpperCase()}
          </AppText>
          <View style={styles.listGap}>
            {activeMembers.length === 0 ? (
              <AppText baseSize={15} style={{ color: mutedInk }}>
                {t('home.groupPrayerListEmpty')}
              </AppText>
            ) : (
              activeMembers.map((item) =>
                renderPrayerRow(item, item.requestDetails.trim() || '—')
              )
            )}
          </View>
        </View>

        <View style={styles.block}>
          <AppText baseSize={13} style={[styles.blockTitle, { color: ink }]}>
            {t('home.sections.praiseReports').toUpperCase()}
          </AppText>
          <View style={styles.listGap}>
            {praiseMembers.length === 0 ? (
              <AppText baseSize={15} style={{ color: mutedInk }}>
                {t('home.groupPraiseReportsEmpty')}
              </AppText>
            ) : (
              praiseMembers.map((item) => renderPrayerRow(item, praiseSubtitle(item)))
            )}
          </View>
        </View>
      </ScrollView>

      <Modal
        visible={memberModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closeMemberModal}
      >
        <KeyboardAvoidingView
          style={styles.modalRoot}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('home.groupMemberCancel')}
            style={[styles.modalFill, StyleSheet.absoluteFillObject]}
            onPress={closeMemberModal}
          />
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.colors.background,
                paddingBottom: Math.max(insets.bottom, 16),
                maxHeight: windowHeight * 0.78,
              },
            ]}
          >
            <AppText baseSize={18} style={[styles.modalTitle, { color: ink }]}>
              {modalTitle}
            </AppText>
            <AppText baseSize={13} style={[styles.inviteHint, { color: mutedInk }]}>
              {t('home.groupMemberInviteHint')}
            </AppText>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <AppText baseSize={13} style={[styles.fieldLabel, { color: mutedInk }]}>
                {t('home.groupMemberEmailLabel')}
              </AppText>
              <TextInput
                accessibilityLabel={t('home.groupMemberEmailPlaceholder')}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                placeholder={t('home.groupMemberEmailPlaceholder')}
                placeholderTextColor={mutedInk}
                textContentType="emailAddress"
                value={draftEmail}
                onChangeText={setDraftEmail}
                style={[
                  styles.textInput,
                  draftEmail.trim().length > 0 && !emailLooksValid
                    ? styles.textInputInvalid
                    : null,
                  { color: ink, backgroundColor: surface },
                ]}
              />
              {draftEmail.trim().length > 0 && !emailLooksValid ? (
                <AppText baseSize={13} style={[styles.emailError, { color: '#E53935' }]}>
                  {t('home.groupMemberEmailInvalid')}
                </AppText>
              ) : null}

              <View style={styles.switchRow}>
                <AppText baseSize={15} style={[styles.switchLabel, { color: ink }]}>
                  {t('home.groupMemberPermEditRequests')}
                </AppText>
                <Switch
                  accessibilityRole="switch"
                  value={draftPermEdit}
                  onValueChange={setDraftPermEdit}
                  trackColor={{ false: mutedInk, true: brand }}
                  thumbColor={switchThumb}
                />
              </View>
              <View style={styles.switchRow}>
                <AppText baseSize={15} style={[styles.switchLabel, { color: ink }]}>
                  {t('home.groupMemberPermManageMembers')}
                </AppText>
                <Switch
                  accessibilityRole="switch"
                  value={draftPermManage}
                  onValueChange={setDraftPermManage}
                  trackColor={{ false: mutedInk, true: brand }}
                  thumbColor={switchThumb}
                />
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.groupMemberSave')}
                onPress={saveMember}
                disabled={!canSaveMember}
                style={({ pressed }) => [
                  styles.primaryButton,
                  {
                    backgroundColor: brand,
                    opacity: !canSaveMember ? 0.45 : pressed ? 0.88 : 1,
                  },
                ]}
              >
                <AppText baseSize={16} style={{ color: theme.colors.onPrimary, fontWeight: '600' }}>
                  {t('home.groupMemberSave')}
                </AppText>
              </Pressable>

              {editingMember ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('home.groupMemberRemove')}
                  onPress={confirmRemoveMember}
                  style={({ pressed }) => [
                    styles.destructiveButton,
                    { opacity: pressed ? 0.75 : 1 },
                  ]}
                >
                  <AppText baseSize={16} style={{ color: '#E53935', fontWeight: '600' }}>
                    {t('home.groupMemberRemove')}
                  </AppText>
                </Pressable>
              ) : null}

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('home.groupMemberCancel')}
                onPress={closeMemberModal}
                style={({ pressed }) => [styles.textButton, { opacity: pressed ? 0.65 : 1 }]}
              >
                <AppText baseSize={16} style={{ color: brand, fontWeight: '600' }}>
                  {t('home.groupMemberCancel')}
                </AppText>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
      <SignInRequiredModal
        visible={signInModalOpen}
        message={t('authGate.bodyGroup')}
        onClose={() => {
          setSignInModalOpen(false);
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/(tabs)');
          }
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingBottom: 12,
  },
  navRow: {
    marginBottom: 8,
  },
  backHit: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    paddingVertical: 8,
    paddingRight: 12,
  },
  backChevron: {
    fontSize: 28,
    lineHeight: 32,
    marginTop: -2,
    fontWeight: '400',
  },
  backLabel: {
    fontWeight: '600',
  },
  pageTitle: {
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 8,
  },
  personalGroupNote: {
    lineHeight: 20,
    marginBottom: 16,
  },
  scroll: {
    flex: 1,
  },
  pageStack: {
    gap: 28,
  },
  block: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  blockTitle: {
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  blockTitleFlex: {
    flex: 1,
    minWidth: 0,
  },
  listGap: {
    gap: 10,
    marginTop: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowText: {
    flex: 1,
    gap: 4,
    minWidth: 0,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalFill: {
    backgroundColor: 'transparent',
  },
  modalCard: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  modalTitle: {
    fontWeight: '700',
    marginBottom: 8,
  },
  inviteHint: {
    lineHeight: 18,
    marginBottom: 14,
  },
  fieldLabel: {
    marginBottom: 6,
    fontWeight: '600',
  },
  textInput: {
    minHeight: 44,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  textInputInvalid: {
    borderColor: '#E53935',
    marginBottom: 8,
  },
  emailError: {
    marginTop: 6,
    marginBottom: 10,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginBottom: 14,
  },
  switchLabel: {
    flex: 1,
    minWidth: 0,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  destructiveButton: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  textButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
});
