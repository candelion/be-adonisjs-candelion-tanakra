import { DateTime } from 'luxon'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { BaseModel, belongsTo, column, hasMany } from '@adonisjs/lucid/orm'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { type AccessToken, DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import Company from '#models/company'
import GamificationLevel from '#models/gamification_level'
import Certificate from '#models/certificate'
import UserKnowledgeMetric from '#models/user_knowledge_metric'
import type { SupportedLocale, UserRole } from '../types/vexora.js'

const AuthFinder = withAuthFinder(() => hash.use('scrypt'), {
  uids: ['email'],
  passwordColumnName: 'password',
})

export default class User extends compose(BaseModel, AuthFinder) {
  static table = 'users'

  static accessTokens = DbAccessTokensProvider.forModel(User, {
    expiresIn: '30 days',
    prefix: 'vxr_',
    table: 'auth_access_tokens',
    type: 'auth_token',
    tokenSecretLength: 40,
  })

  declare currentAccessToken?: AccessToken

  @column({ isPrimary: true })
  declare id: string

  @column()
  declare companyId: string | null

  @column()
  declare role: UserRole

  @column()
  declare fullName: string

  @column()
  declare email: string

  @column({ serializeAs: null })
  declare password: string

  @column({ columnName: 'avatar_r2_key' })
  declare avatarR2Key: string | null

  @column()
  declare jobTitle: string | null

  @column()
  declare department: string | null

  @column()
  declare bio: string | null

  @column()
  declare preferredLanguage: SupportedLocale

  @column()
  declare learnerExp: number

  @column()
  declare learnerLevelId: string | null

  @column()
  declare creatorExp: number

  @column()
  declare creatorLevelId: string | null

  @column()
  declare isActive: boolean

  @column.dateTime()
  declare lastLoginAt: DateTime | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime

  @column.dateTime()
  declare deletedAt: DateTime | null

  @belongsTo(() => Company)
  declare company: BelongsTo<typeof Company>

  @belongsTo(() => GamificationLevel, { foreignKey: 'learnerLevelId' })
  declare learnerLevel: BelongsTo<typeof GamificationLevel>

  @belongsTo(() => GamificationLevel, { foreignKey: 'creatorLevelId' })
  declare creatorLevel: BelongsTo<typeof GamificationLevel>

  @hasMany(() => Certificate)
  declare certificates: HasMany<typeof Certificate>

  @hasMany(() => UserKnowledgeMetric)
  declare knowledgeMetrics: HasMany<typeof UserKnowledgeMetric>

  get initials() {
    const parts = this.fullName.trim().split(/\s+/)
    if (parts.length >= 2) {
      return `${parts[0].charAt(0)}${parts[1].charAt(0)}`.toUpperCase()
    }
    return this.fullName.slice(0, 2).toUpperCase()
  }
}
