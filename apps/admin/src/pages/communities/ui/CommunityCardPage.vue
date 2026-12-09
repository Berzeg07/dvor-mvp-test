<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import type { CommunityDetail, StaffUser } from '@dvor/shared'
import { fetchCommunity, updateCommunity } from '@/entities/community'
import { useSessionStore } from '@/entities/session'
import { fetchManagers, useStaffStore } from '@/entities/staff'
import { adminErrorText } from '@/shared/lib/admin-error-text'
import { UiSkeleton } from '@/shared/ui/skeleton'

const route = useRoute()
const session = useSessionStore()
const staff = useStaffStore()
const detail = ref<CommunityDetail | null>(null)
const managers = ref<StaffUser[]>([])
const name = ref('')
const address = ref('')
const managerId = ref('')
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const canEdit = computed(() =>
  staff.profile?.sections.some((grant) => grant.section === 'communities' && grant.access === 'full'),
)
const isAdmin = computed(() => session.user?.role === 'admin')
const managerOptions = computed(() => {
  const options = managers.value
    .filter((user) => user.isActive && user.role === 'moderator')
    .map((user) => ({ title: user.displayName, value: user.id }))
  if (detail.value && !options.some((option) => option.value === detail.value?.manager.id)) {
    options.unshift({ title: detail.value.manager.displayName, value: detail.value.manager.id })
  }
  return options
})

function apply(card: CommunityDetail) {
  detail.value = card
  name.value = card.name
  address.value = card.address
  managerId.value = card.manager.id
}

async function load() {
  loading.value = true
  errorMessage.value = ''
  try {
    const card = await fetchCommunity(String(route.params.id))
    apply(card)
    if (isAdmin.value) {
      const staffList = await fetchManagers()
      managers.value = staffList.items
    }
  } catch (error) {
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  errorMessage.value = ''
  successMessage.value = ''
  try {
    const card = await updateCommunity(String(route.params.id), {
      name: name.value,
      address: address.value,
      ...(isAdmin.value ? { managerId: managerId.value } : {}),
    })
    apply(card)
    successMessage.value = 'Сообщество сохранено'
  } catch (error) {
    errorMessage.value = adminErrorText(error instanceof Error ? error.message : '')
  } finally {
    saving.value = false
  }
}

async function copy(url: string) {
  try {
    await navigator.clipboard.writeText(url)
    successMessage.value = 'Ссылка скопирована'
  } catch {
    errorMessage.value = 'Не удалось скопировать ссылку'
  }
}

onMounted(load)
</script>

<template>
  <section class="community-card">
    <RouterLink class="community-card__back" to="/communities">К списку</RouterLink>
    <UiSkeleton v-if="loading" height="8rem" />
    <v-alert v-else-if="errorMessage && !detail" type="error" density="compact">{{ errorMessage }}</v-alert>
    <template v-else-if="detail">
      <h1 class="admin-panel__page-title">{{ detail.name }}</h1>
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
      <v-card class="admin-panel__card community-card__form" flat>
        <v-form @submit.prevent="save">
          <v-text-field v-model="name" label="Название" :disabled="!canEdit" />
          <v-text-field v-model="address" label="Адрес" :disabled="!canEdit" />
          <div class="community-card__manager-row">
            <v-select
              v-if="isAdmin"
              v-model="managerId"
              class="community-card__manager-select"
              label="Управляющий"
              :items="managerOptions"
              :disabled="!canEdit"
              hide-details
            />
            <p v-else class="community-card__manager">Управляющий: {{ detail.manager.displayName }}</p>
            <v-btn
              v-if="canEdit"
              class="admin-panel__btn-primary community-card__save"
              type="submit"
              :loading="saving"
            >
              Сохранить
            </v-btn>
          </div>
          <div class="community-card__invite">
            <p class="community-card__invite-label">Ссылка приглашения</p>
            <div v-if="detail.invite" class="community-card__invite-row">
              <span class="community-card__invite-url">{{ detail.invite.url }}</span>
              <v-btn
                icon="mdi-content-copy"
                variant="text"
                size="small"
                aria-label="Скопировать ссылку приглашения"
                title="Скопировать"
                @click="copy(detail.invite.url)"
              />
            </div>
            <p v-else class="community-card__manager">Ссылка не действует</p>
          </div>
        </v-form>
      </v-card>
      <h2 class="community-card__residents-title">Жители</h2>
      <v-card class="admin-panel__card" flat>
        <v-data-table
          :headers="[{ title: 'Имя', key: 'displayName' }]"
          :items="detail.residents"
          item-value="id"
        >
          <template #no-data>Жителей пока нет</template>
        </v-data-table>
      </v-card>
    </template>
  </section>
</template>

<style scoped lang="scss">
.community-card {
  display: flex;
  flex-direction: column;
  gap: to-rem(16);

  &__back {
    color: var(--admin-primary);
    text-decoration: none;
  }

  &__form {
    max-width: to-rem(640);
    padding: to-rem(16);
  }

  &__manager-row {
    display: flex;
    align-items: flex-end;
    gap: to-rem(12);
    margin-bottom: to-rem(16);
  }

  &__manager-select {
    flex: 1;
    min-width: 0;
  }

  &__manager {
    flex: 1;
    margin: 0 0 to-rem(8);
  }

  &__save {
    flex-shrink: 0;
    margin-bottom: to-rem(4);
  }

  &__invite-label {
    margin: 0;
    color: var(--admin-muted);
    font-size: to-rem(12);
  }

  &__invite-row {
    display: flex;
    align-items: center;
    gap: to-rem(4);
  }

  &__invite-url {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__residents-title {
    margin: 0;
    font-size: to-rem(16);
    font-weight: 600;
  }
}
</style>
