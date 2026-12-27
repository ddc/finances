from core.views import (
    BankViewSet,
    CompanyViewSet,
    CurrencyViewSet,
    DashboardView,
    DepositFileView,
    DepositViewSet,
    ExpenseCategoryViewSet,
    ExpenseFileView,
    ExpenseSubCategoryViewSet,
    ExpenseViewSet,
    LoginView,
    LogoutView,
    MeView,
    NfeSampleViewSet,
    PersonalDashboardView,
    PersonalDepositFileView,
    PersonalDepositSourceViewSet,
    PersonalDepositViewSet,
    PersonalExpenseCategoryViewSet,
    PersonalExpenseFileView,
    PersonalExpenseSubCategoryViewSet,
    PersonalExpenseViewSet,
    TransferFileView,
    TransferViewSet,
)
from django.urls import include, path
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
router.register(r"expense-categories", ExpenseCategoryViewSet)
router.register(r"expense-sub-categories", ExpenseSubCategoryViewSet)
router.register(r"currencies", CurrencyViewSet)
router.register(r"companies", CompanyViewSet)
router.register(r"banks", BankViewSet)
router.register(r"expenses", ExpenseViewSet)
router.register(r"deposits", DepositViewSet)
router.register(r"transfers", TransferViewSet)
router.register(r"nfe-samples", NfeSampleViewSet)
router.register(r"personal/expense-categories", PersonalExpenseCategoryViewSet)
router.register(r"personal/expense-sub-categories", PersonalExpenseSubCategoryViewSet)
router.register(r"personal/expenses", PersonalExpenseViewSet)
router.register(r"personal/deposit-sources", PersonalDepositSourceViewSet)
router.register(r"personal/deposits", PersonalDepositViewSet)

urlpatterns = [
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("dashboard/", DashboardView.as_view(), name="dashboard"),
    path("expenses/<uuid:pk>/file/<str:file_type>/", ExpenseFileView.as_view(), name="expense-file"),
    path("deposits/<uuid:pk>/file/<str:file_type>/", DepositFileView.as_view(), name="deposit-file"),
    path("transfers/<uuid:pk>/file/", TransferFileView.as_view(), name="transfer-file"),
    path("personal/dashboard/", PersonalDashboardView.as_view(), name="personal-dashboard"),
    path(
        "personal/expenses/<uuid:pk>/file/<str:file_type>/",
        PersonalExpenseFileView.as_view(),
        name="personal-expense-file",
    ),
    path("personal/deposits/<uuid:pk>/file/", PersonalDepositFileView.as_view(), name="personal-deposit-file"),
    path("", include(router.urls)),
]
