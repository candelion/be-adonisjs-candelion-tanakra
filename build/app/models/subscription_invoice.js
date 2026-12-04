var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { DateTime } from 'luxon';
import { BaseModel, belongsTo, column } from '@adonisjs/lucid/orm';
import Company from '#models/company';
import SubscriptionPlan from '#models/subscription_plan';
export default class SubscriptionInvoice extends BaseModel {
    static table = 'subscription_invoices';
}
__decorate([
    column({ isPrimary: true }),
    __metadata("design:type", String)
], SubscriptionInvoice.prototype, "id", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionInvoice.prototype, "companyId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionInvoice.prototype, "subscriptionPlanId", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionInvoice.prototype, "invoiceNumber", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionInvoice.prototype, "currency", void 0);
__decorate([
    column(),
    __metadata("design:type", Number)
], SubscriptionInvoice.prototype, "amount", void 0);
__decorate([
    column(),
    __metadata("design:type", String)
], SubscriptionInvoice.prototype, "status", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionInvoice.prototype, "paymentGateway", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionInvoice.prototype, "externalReferenceId", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionInvoice.prototype, "paymentUrl", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], SubscriptionInvoice.prototype, "periodStartsAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", DateTime)
], SubscriptionInvoice.prototype, "periodEndsAt", void 0);
__decorate([
    column.dateTime(),
    __metadata("design:type", Object)
], SubscriptionInvoice.prototype, "paidAt", void 0);
__decorate([
    column(),
    __metadata("design:type", Object)
], SubscriptionInvoice.prototype, "metadata", void 0);
__decorate([
    column.dateTime({ autoCreate: true }),
    __metadata("design:type", DateTime)
], SubscriptionInvoice.prototype, "createdAt", void 0);
__decorate([
    column.dateTime({ autoCreate: true, autoUpdate: true }),
    __metadata("design:type", DateTime)
], SubscriptionInvoice.prototype, "updatedAt", void 0);
__decorate([
    belongsTo(() => Company),
    __metadata("design:type", Object)
], SubscriptionInvoice.prototype, "company", void 0);
__decorate([
    belongsTo(() => SubscriptionPlan),
    __metadata("design:type", Object)
], SubscriptionInvoice.prototype, "subscriptionPlan", void 0);
//# sourceMappingURL=subscription_invoice.js.map