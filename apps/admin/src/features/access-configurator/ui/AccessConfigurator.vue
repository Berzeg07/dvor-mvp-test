<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  SECTION_LABELS,
  STAFF_SECTIONS,
  sectionLabel,
  type StaffGrant,
  type StaffSection,
  type StaffUser,
} from '@dvor/shared'
import {
  createManager,
  deleteManager,
  fetchManagers,
  resetManagerPassword,
  updateManager,
} from '@/entities/staff'
import { ApiError } from '@/shared/api/http'
import { adminErrorText } from '@/shared/lib/admin-error-text'

type TransferCommunity = { id: string; name: string }

const items = ref<StaffUser[]>([])
const loading = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const formDialog = ref(false)
const formDialogError = ref('')
const saving = ref(false)
const editingUser = ref<StaffUser | null>(null)
const email = ref('')
const displayName = ref('')
const isActive = ref(true)
const sections = ref<StaffGrant[]>([])
const newSection = ref<StaffSection | null>(null)
const newLevel = ref<StaffGrant['access']>('full')

const passwordDialog = ref(false)
const generatedPassword = ref('')
const passwordCopied = ref(false)

const deleteDialog = ref(false)
const deleteTarget = ref<StaffUser | null>(null)

const transferDialog = ref(false)
const transferTargetId = ref<string | null>(null)
const transferCommunities = ref<TransferCommunity[]>([])
const transferMode = ref<'disable' | 'delete'>('delete')

const headers = [
  { title: 'Email / логин', key: 'email' },
  { title: 'Имя', key: 'displayName' },
  { title: 'Роль', key: 'role' },
  { title: 'Статус', key: 'isActive', sortable: false },
  { title: 'Разделы', key: 'sections', sortable: false },
  { title: 'Сообщества', key: 'communities', sortable: false },
  { title: '', key: 'actions', sortable: false, width: 140 },
]

const levelItems = [
  { title: 'Полный', value: 'full' },
  { title: 'Ограниченный', value: 'limited' },
]

const availableSections = computed(() => {
  const used = new Set(sections.value.map((grant) => grant.section))
  return STAFF_SECTIONS.filter((section) => !used.has(section)).map((section) => ({
    title: SECTION_LABELS[section],
    value: section,
  }))
})

const transferCandidates = computed(() =>
  items.value
    .filter((user) => user.role === 'moderator' && user.isActive && user.id !== editingUser.value?.id && user.id !== deleteTarget.value?.id)
    .map((user) => ({ title: user.displayName, value: user.id })),
)

function roleLabel(role: StaffUser['role']) {
  return role === 'admin' ? 'Суперадмин' : 'Управляющий'
}

function sectionsSummary(user: StaffUser) {
  if (user.role === 'admin') return 'Все разделы'
  if (!user.sections.length) return '—'
  return user.sections.map((grant) => sectionLabel(grant.section, grant.access)).join(', ')
}

function communitiesSummary(user: StaffUser) {
  if (!user.communities.length) return '—'
  return user.communities.map((community) => community.name).join(', ')
}

async function loadItems() {
  loading.value = true
  errorMessage.value = ''
  try {
    const response = await fetchManagers()
    items.value = response.items
  } catch (error) {
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
    items.value = []
  } finally {
    loading.value = false
  }
}

onMounted(loadItems)

function openCreate() {
  editingUser.value = null
  email.value = ''
  displayName.value = ''
  isActive.value = true
  sections.value = [{ section: 'communities', access: 'full' }]
  newSection.value = null
  formDialogError.value = ''
  formDialog.value = true
}

function openEdit(user: StaffUser) {
  if (user.role === 'admin') return
  editingUser.value = user
  email.value = user.email
  displayName.value = user.displayName
  isActive.value = user.isActive
  sections.value = user.sections.map((grant) => ({ ...grant }))
  formDialogError.value = ''
  formDialog.value = true
}

function addSection() {
  if (!newSection.value) return
  sections.value = [...sections.value, { section: newSection.value, access: newLevel.value }]
  newSection.value = null
  newLevel.value = 'full'
}

function removeSection(section: StaffSection) {
  sections.value = sections.value.filter((grant) => grant.section !== section)
}

function showPassword(password: string, message: string) {
  generatedPassword.value = password
  passwordCopied.value = false
  passwordDialog.value = true
  successMessage.value = message
}

function readTransfer(error: unknown) {
  if (!(error instanceof ApiError) || error.message !== 'TRANSFER_REQUIRED') return null
  const body = error.body as { communities?: TransferCommunity[] }
  return body.communities ?? []
}

async function save(transferToUserId?: string) {
  if (!email.value.trim() || displayName.value.trim().length < 2) {
    formDialogError.value = 'Укажите почту и имя'
    return
  }
  saving.value = true
  formDialogError.value = ''
  try {
    if (editingUser.value) {
      await updateManager(editingUser.value.id, {
        displayName: displayName.value.trim(),
        isActive: isActive.value,
        sections: sections.value,
        transferToUserId,
      })
      successMessage.value = 'Управляющий обновлён'
    } else {
      const response = await createManager({
        email: email.value.trim(),
        displayName: displayName.value.trim(),
        sections: sections.value,
      })
      showPassword(response.password, 'Управляющий создан. Пароль показывается один раз')
    }
    formDialog.value = false
    transferDialog.value = false
    await loadItems()
  } catch (error) {
    const communities = readTransfer(error)
    if (communities && editingUser.value) {
      transferMode.value = 'disable'
      transferTargetId.value = null
      transferCommunities.value = communities
      deleteTarget.value = editingUser.value
      transferDialog.value = true
    } else {
      const code = error instanceof Error ? error.message : ''
      formDialogError.value = adminErrorText(code)
    }
  } finally {
    saving.value = false
  }
}

async function resetPassword(user: StaffUser) {
  errorMessage.value = ''
  try {
    const response = await resetManagerPassword(user.id)
    showPassword(response.password, 'Пароль сброшен. Старые сессии закрыты')
  } catch (error) {
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
  }
}

function openDelete(user: StaffUser) {
  deleteTarget.value = user
  editingUser.value = user
  deleteDialog.value = true
}

async function confirmDelete(transferToUserId?: string) {
  if (!deleteTarget.value) return
  errorMessage.value = ''
  try {
    await deleteManager(deleteTarget.value.id, transferToUserId)
    successMessage.value = 'Управляющий удалён'
    deleteDialog.value = false
    transferDialog.value = false
    await loadItems()
  } catch (error) {
    const communities = readTransfer(error)
    if (communities) {
      transferMode.value = 'delete'
      transferCommunities.value = communities
      transferTargetId.value = null
      deleteDialog.value = false
      transferDialog.value = true
      return
    }
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
  }
}

async function confirmTransfer() {
  if (!transferTargetId.value) {
    errorMessage.value = 'Выберите управляющего, который примет сообщества'
    return
  }
  if (transferMode.value === 'delete') {
    await confirmDelete(transferTargetId.value)
    return
  }
  isActive.value = false
  await save(transferTargetId.value)
}

async function copyPassword() {
  try {
    await navigator.clipboard.writeText(generatedPassword.value)
    passwordCopied.value = true
    successMessage.value = 'Пароль скопирован'
  } catch {
    errorMessage.value = 'Не удалось скопировать пароль'
  }
}
</script>

<template>
  <section class="access-configurator">
    <header class="access-configurator__head">
      <div>
        <h1 class="admin-panel__page-title">Конфигуратор доступа</h1>
        <p class="access-configurator__hint">
          Управление управляющими и доступом к разделам. Доступно только суперадмину.
        </p>
      </div>
      <v-btn class="admin-panel__btn-primary" prepend-icon="mdi-plus" @click="openCreate">
        Добавить управляющего
      </v-btn>
    </header>

    <v-alert v-if="errorMessage" type="error" variant="tonal" closable @click:close="errorMessage = ''">
      {{ errorMessage }}
    </v-alert>
    <v-alert
      v-if="successMessage"
      type="success"
      variant="tonal"
      closable
      @click:close="successMessage = ''"
    >
      {{ successMessage }}
    </v-alert>

    <v-card class="admin-panel__card" flat>
      <v-data-table
        :headers="headers"
        :items="items"
        :loading="loading"
        item-value="id"
        :items-per-page="20"
        hover
      >
        <template #[`item.email`]="{ item }">
          <button
            v-if="item.role !== 'admin'"
            type="button"
            class="admin-panel__link"
            @click="openEdit(item)"
          >
            {{ item.email }}
          </button>
          <span v-else>{{ item.email }}</span>
        </template>
        <template #[`item.role`]="{ item }">{{ roleLabel(item.role) }}</template>
        <template #[`item.isActive`]="{ item }">
          <v-chip size="small" :color="item.isActive ? 'success' : 'default'" variant="tonal">
            {{ item.isActive ? 'Активен' : 'Отключён' }}
          </v-chip>
        </template>
        <template #[`item.sections`]="{ item }">{{ sectionsSummary(item) }}</template>
        <template #[`item.communities`]="{ item }">{{ communitiesSummary(item) }}</template>
        <template #[`item.actions`]="{ item }">
          <div v-if="item.role !== 'admin'" class="access-configurator__actions">
            <v-btn icon="mdi-pencil" variant="text" size="small" title="Изменить" @click="openEdit(item)" />
            <v-btn
              icon="mdi-lock-reset"
              variant="text"
              size="small"
              title="Сбросить пароль"
              @click="resetPassword(item)"
            />
            <v-btn
              icon="mdi-delete"
              variant="text"
              size="small"
              color="error"
              title="Удалить"
              @click="openDelete(item)"
            />
          </div>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog v-model="formDialog" max-width="720" persistent>
      <v-card>
        <v-card-title>{{ editingUser ? 'Редактирование управляющего' : 'Новый управляющий' }}</v-card-title>
        <v-card-text class="access-configurator__form">
          <v-alert v-if="formDialogError" type="error" variant="tonal">{{ formDialogError }}</v-alert>
          <v-text-field v-model="email" label="Email / логин" type="email" :disabled="Boolean(editingUser)" />
          <v-text-field v-model="displayName" label="Имя" />
          <v-switch v-if="editingUser" v-model="isActive" label="Активен" color="primary" hide-details />
          <div class="access-configurator__sections">
            <p>Разделы</p>
            <div v-for="grant in sections" :key="grant.section" class="access-configurator__section">
              <span>{{ sectionLabel(grant.section, grant.access) }}</span>
              <v-btn icon="mdi-close" size="x-small" variant="text" @click="removeSection(grant.section)" />
            </div>
            <div class="access-configurator__section-add">
              <v-select
                v-model="newSection"
                :items="availableSections"
                label="Раздел"
                density="compact"
                hide-details
              />
              <v-select v-model="newLevel" :items="levelItems" label="Доступ" density="compact" hide-details />
              <v-btn variant="tonal" :disabled="!newSection" @click="addSection">Добавить</v-btn>
            </div>
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="formDialog = false">Отмена</v-btn>
          <v-btn class="admin-panel__btn-primary" :loading="saving" @click="save()">Сохранить</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="passwordDialog" max-width="480">
      <v-card>
        <v-card-title>Пароль управляющего</v-card-title>
        <v-card-text class="access-configurator__password-dialog">
          <p class="access-configurator__password-hint">
            Скопируйте пароль сейчас. Повторно он не показывается.
          </p>
          <div class="access-configurator__password-row">
            <p class="access-configurator__password">{{ generatedPassword }}</p>
            <v-btn
              icon="mdi-content-copy"
              variant="text"
              aria-label="Скопировать пароль"
              title="Скопировать"
              @click="copyPassword"
            />
          </div>
          <p v-if="passwordCopied" class="access-configurator__password-copied">Пароль скопирован</p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn class="admin-panel__btn-primary" @click="passwordDialog = false">Закрыть</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="deleteDialog" max-width="480">
      <v-card>
        <v-card-title>Удалить управляющего</v-card-title>
        <v-card-text>
          {{ deleteTarget?.displayName }} потеряет вход в кабинет. Сообщества, где он единственный
          управляющий, нужно будет передать.
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="deleteDialog = false">Отмена</v-btn>
          <v-btn color="error" @click="confirmDelete()">Удалить</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="transferDialog" max-width="560" persistent>
      <v-card>
        <v-card-title>Передать сообщества</v-card-title>
        <v-card-text class="access-configurator__form">
          <p>Эти дома останутся без управляющего, если никого не выбрать.</p>
          <ul>
            <li v-for="community in transferCommunities" :key="community.id">{{ community.name }}</li>
          </ul>
          <v-select
            v-model="transferTargetId"
            :items="transferCandidates"
            label="Новый управляющий"
            :disabled="!transferCandidates.length"
          />
          <p v-if="!transferCandidates.length">Сначала создайте другого активного управляющего.</p>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="transferDialog = false">Отмена</v-btn>
          <v-btn class="admin-panel__btn-primary" @click="confirmTransfer">Передать</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </section>
</template>

<style scoped lang="scss">
.access-configurator {
  display: flex;
  flex-direction: column;
  gap: to-rem(16);

  &__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: to-rem(16);
  }

  &__hint {
    margin: 0;
    color: var(--admin-muted);
  }

  &__actions {
    display: flex;
    justify-content: flex-end;
  }

  &__form {
    display: flex;
    flex-direction: column;
    gap: to-rem(8);
  }

  &__sections {
    display: flex;
    flex-direction: column;
    gap: to-rem(8);
  }

  &__section,
  &__section-add {
    display: flex;
    align-items: center;
    gap: to-rem(8);
  }

  &__password-dialog {
    display: flex;
    flex-direction: column;
    gap: to-rem(12);
  }

  &__password-hint,
  &__password-copied {
    margin: 0;
  }

  &__password-hint {
    color: var(--admin-muted);
  }

  &__password-row {
    display: flex;
    align-items: center;
    gap: to-rem(8);
    padding: to-rem(4) to-rem(4) to-rem(4) to-rem(12);
    border: 1px solid var(--admin-border);
    border-radius: to-rem(4);
    background: #f6f7f7;
  }

  &__password {
    flex: 1;
    min-width: 0;
    margin: 0;
    font-family: ui-monospace, Consolas, monospace;
    font-size: to-rem(18);
    letter-spacing: 0.04em;
    word-break: break-all;
  }

  &__password-copied {
    color: var(--admin-primary);
    font-size: to-rem(13);
  }
}
</style>
