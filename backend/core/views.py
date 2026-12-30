from core.constants.messages import INVALID_CREDENTIALS, INVALID_PARAMETER
from core.constants.variables import COMPANY_TRANSFER_SOURCE, MAX_YEAR, MIN_YEAR
from core.models import (
    Bank,
    Company,
    Currency,
    Deposit,
    Expense,
    ExpenseCategory,
    ExpenseSubCategory,
    NfeSample,
    PersonalDeposit,
    PersonalDepositSource,
    PersonalExpense,
    PersonalExpenseCategory,
    PersonalExpenseSubCategory,
    Transfer,
)
from core.permissions import IsAdminOrReadOnly
from core.serializers import (
    BankSerializer,
    CompanySerializer,
    CurrencySerializer,
    DepositSerializer,
    ExpenseCategorySerializer,
    ExpenseSerializer,
    ExpenseSubCategorySerializer,
    LoginSerializer,
    NfeSerializer,
    PersonalDepositSerializer,
    PersonalDepositSourceSerializer,
    PersonalExpenseCategorySerializer,
    PersonalExpenseSerializer,
    PersonalExpenseSubCategorySerializer,
    TransferAsDepositSerializer,
    TransferSerializer,
    UserSerializer,
)
from core.services.dashboard import get_dashboard_data, get_personal_dashboard_data
from core.services.files import without_file_contents
from core.services.ptax import get_ptax_rate
from django.conf import settings
from django.contrib.auth import authenticate
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView


def _int_param(request: Request, name: str, minimum: int, maximum: int) -> int | None:
    """Return an integer query parameter, rejecting invalid or out of range values."""
    value = request.query_params.get(name)
    if not value:
        return None
    if not (value.isascii() and value.isdigit() and len(value) <= 4 and minimum <= int(value) <= maximum):
        raise ValidationError({name: [INVALID_PARAMETER]})
    return int(value)


def _period_params(request: Request) -> tuple[int | None, int | None]:
    """Return the validated year and month query parameters."""
    return _int_param(request, "year", MIN_YEAR, MAX_YEAR), _int_param(request, "month", 1, 12)


class LoggingModelViewSet(viewsets.ModelViewSet):
    """Base ViewSet that logs all CRUD operations including validation errors."""

    def _get_param(self, key: str):
        return self.request.GET.get(key)

    def _filter_by_year_month(self, qs, date_field: str):
        year, month = _period_params(self.request)
        if year:
            qs = qs.filter(**{date_field + "__year": year})
        if month:
            qs = qs.filter(**{date_field + "__month": month})
        return qs

    def create(self, request, *args, **kwargs):
        settings.LOG.info(
            self.__class__.__name__ + " CREATE by " + str(request.user) + " fields=" + str(sorted(request.data))
        )
        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            settings.LOG.warning(self.__class__.__name__ + " validation error: " + str(serializer.errors))
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        self.perform_create(serializer)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        settings.LOG.info(
            self.__class__.__name__
            + " UPDATE by "
            + str(request.user)
            + " id="
            + str(kwargs.get("pk"))
            + " fields="
            + str(sorted(request.data))
        )
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        if not serializer.is_valid():
            settings.LOG.warning(self.__class__.__name__ + " validation error: " + str(serializer.errors))
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        self.perform_update(serializer)
        return Response(serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        settings.LOG.info(self.__class__.__name__ + " DELETE by " + str(request.user) + " id=" + str(instance.pk))
        self.perform_destroy(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        settings.LOG.debug(self.__class__.__name__ + " RETRIEVE by " + str(request.user) + " id=" + str(instance.pk))
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        settings.LOG.debug(
            self.__class__.__name__
            + " LIST by "
            + str(request.user)
            + " params="
            + str(dict(request.query_params))
            + " count="
            + str(qs.count())
        )
        qs = without_file_contents(qs, getattr(qs.model, "FILE_FIELDS", ()))
        serializer = self.get_serializer(qs, many=True)
        return Response(serializer.data)


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @staticmethod
    def post(request: Request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(
            username=serializer.validated_data["username"],
            password=serializer.validated_data["password"],
        )
        if not user:
            settings.LOG.warning("Failed login attempt for: " + serializer.validated_data["username"])
            return Response({"detail": INVALID_CREDENTIALS}, status=status.HTTP_401_UNAUTHORIZED)
        # Delete old token if exists, create fresh one (resets expiry)
        Token.objects.filter(user=user).delete()
        token = Token.objects.create(user=user)
        settings.LOG.info("User logged in: " + user.get_username())
        response = Response({"user": UserSerializer(user).data})
        response.set_cookie(
            key="auth_token",
            value=token.key,
            httponly=True,
            secure=True,
            samesite="Lax",
            max_age=settings.ENV.TOKEN_EXPIRY_HOURS * 3600,
            path="/",
        )
        return response


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    @staticmethod
    def post(request: Request):
        request.user.auth_token.delete()
        settings.LOG.info("User logged out: " + request.user.get_username())
        response = Response(status=status.HTTP_204_NO_CONTENT)
        response.delete_cookie("auth_token", path="/")
        return response


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    @staticmethod
    def get(request: Request):
        return Response(UserSerializer(request.user).data)


class DashboardView(APIView):
    permission_classes = [IsAuthenticated]

    @staticmethod
    def get(request: Request):
        year, month = _period_params(request)
        currency = request.query_params.get("currency", "USD").upper()
        settings.LOG.info(
            "Dashboard requested by "
            + request.user.get_username()
            + ": year="
            + str(year)
            + ", month="
            + str(month)
            + ", currency="
            + currency
        )
        data = get_dashboard_data(year, month=month)
        ptax = get_ptax_rate(currency)
        data["currency"] = currency
        if ptax:
            data["ptax_compra"] = str(ptax["compra"])
            data["ptax_venda"] = str(ptax["venda"])
            data["ptax_data_hora"] = ptax.get("data_hora", "")
        else:
            data["ptax_compra"] = None
            data["ptax_venda"] = None
            data["ptax_data_hora"] = None
        return Response(data)


class PersonalDashboardView(APIView):
    permission_classes = [IsAuthenticated]

    @staticmethod
    def get(request: Request):
        year, month = _period_params(request)
        settings.LOG.info(
            "Personal dashboard requested by "
            + request.user.get_username()
            + ": year="
            + str(year)
            + ", month="
            + str(month)
        )
        return Response(get_personal_dashboard_data(year, month))


class ExpenseViewSet(LoggingModelViewSet):
    queryset = Expense.objects.all().order_by("expense_date")
    serializer_class = ExpenseSerializer
    permission_classes = [IsAdminOrReadOnly]

    @staticmethod
    def _save_files(instance, request):
        receipt = request.FILES.get("receipt_file")
        nfe = request.FILES.get("nfe_file")
        payment = request.FILES.get("payment_file")
        if receipt:
            instance.receipt_file = receipt.read()
            instance.receipt_filename = receipt.name
        if nfe:
            instance.nfe_file = nfe.read()
            instance.nfe_filename = nfe.name
        if payment:
            instance.payment_file = payment.read()
            instance.payment_filename = payment.name
        if receipt or nfe or payment:
            instance.save()

    def perform_create(self, serializer):
        instance = serializer.save(created_by=self.request.user)
        self._save_files(instance, self.request)

    def perform_update(self, serializer):
        instance = serializer.save()
        self._save_files(instance, self.request)

    def get_queryset(self):
        qs = self._filter_by_year_month(super().get_queryset(), "expense_date")
        category = self._get_param("category")
        if category:
            qs = qs.filter(category__code=category)
        sub_category = self._get_param("sub_category")
        if sub_category:
            qs = qs.filter(sub_category__code=sub_category)
        return qs


class DepositViewSet(LoggingModelViewSet):
    queryset = Deposit.objects.all().order_by("deposit_date")
    serializer_class = DepositSerializer
    permission_classes = [IsAdminOrReadOnly]

    @staticmethod
    def _save_files(instance, request):
        nfe = request.FILES.get("nfe_file")
        invoice = request.FILES.get("invoice_file")
        statement = request.FILES.get("transaction_file")
        conversion = request.FILES.get("conversion_file")
        if nfe:
            instance.nfe_file = nfe.read()
            instance.nfe_filename = nfe.name
        if invoice:
            instance.invoice_file = invoice.read()
            instance.invoice_filename = invoice.name
        if statement:
            instance.transaction_file = statement.read()
            instance.transaction_filename = statement.name
        if conversion:
            instance.conversion_file = conversion.read()
            instance.conversion_filename = conversion.name
        if nfe or invoice or statement or conversion:
            instance.save()

    def perform_create(self, serializer):
        instance = serializer.save(created_by=self.request.user)
        self._save_files(instance, self.request)

    def perform_update(self, serializer):
        instance = serializer.save()
        self._save_files(instance, self.request)

    def get_queryset(self):
        return self._filter_by_year_month(super().get_queryset(), "deposit_date")


class TransferViewSet(LoggingModelViewSet):
    queryset = (
        Transfer.objects.select_related("bank").prefetch_related("companies").order_by("transfer_date", "transfer_time")
    )
    serializer_class = TransferSerializer
    permission_classes = [IsAdminOrReadOnly]

    @staticmethod
    def _save_file(instance, request):
        f = request.FILES.get("transfer_file")
        if f:
            instance.transfer_file = f.read()
            instance.transfer_filename = f.name
            instance.save()

    def perform_create(self, serializer):
        instance = serializer.save(created_by=self.request.user)
        self._save_file(instance, self.request)

    def perform_update(self, serializer):
        instance = serializer.save()
        self._save_file(instance, self.request)

    def get_queryset(self):
        qs = self._filter_by_year_month(super().get_queryset(), "transfer_date")
        bank = self._get_param("bank")
        if bank:
            qs = qs.filter(bank__code=bank)
        return qs


class ExpenseCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ExpenseCategory.objects.all()
    serializer_class = ExpenseCategorySerializer
    permission_classes = [IsAuthenticated]


class ExpenseSubCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = ExpenseSubCategory.objects.select_related("parent").all()
    serializer_class = ExpenseSubCategorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = super().get_queryset()
        category = self.request.GET.get("category")
        if category:
            qs = qs.filter(parent__code=category)
        return qs


class PersonalExpenseViewSet(ExpenseViewSet):
    queryset = PersonalExpense.objects.select_related("category", "sub_category").order_by("expense_date")
    serializer_class = PersonalExpenseSerializer


class PersonalExpenseCategoryViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = PersonalExpenseCategory.objects.all()
    serializer_class = PersonalExpenseCategorySerializer
    permission_classes = [IsAuthenticated]


class PersonalExpenseSubCategoryViewSet(ExpenseSubCategoryViewSet):
    queryset = PersonalExpenseSubCategory.objects.select_related("parent").all()
    serializer_class = PersonalExpenseSubCategorySerializer


class PersonalDepositSourceViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = PersonalDepositSource.objects.all()
    serializer_class = PersonalDepositSourceSerializer
    permission_classes = [IsAuthenticated]


class PersonalDepositViewSet(LoggingModelViewSet):
    queryset = (
        PersonalDeposit.objects.select_related("source")
        .prefetch_related("companies")
        .order_by("deposit_date", "deposit_time")
    )
    serializer_class = PersonalDepositSerializer
    permission_classes = [IsAdminOrReadOnly]

    @staticmethod
    def _save_file(instance, request):
        f = request.FILES.get("deposit_file")
        if f:
            instance.deposit_file = f.read()
            instance.deposit_filename = f.name
            instance.save()

    def perform_create(self, serializer):
        instance = serializer.save(created_by=self.request.user)
        self._save_file(instance, self.request)

    def perform_update(self, serializer):
        instance = serializer.save()
        self._save_file(instance, self.request)

    def get_queryset(self):
        qs = self._filter_by_year_month(super().get_queryset(), "deposit_date")
        source = self._get_param("source")
        if source:
            qs = qs.filter(source__code=source)
        return qs

    def list(self, request, *args, **kwargs):
        """List personal deposits together with the transfers received from the company."""
        rows = list(super().list(request, *args, **kwargs).data)
        if self._get_param("source") in (None, "", COMPANY_TRANSFER_SOURCE):
            transfers = self._filter_by_year_month(
                Transfer.objects.select_related("bank").prefetch_related("companies"), "transfer_date"
            )
            transfers = without_file_contents(transfers, Transfer.FILE_FIELDS)
            rows += TransferAsDepositSerializer(transfers, many=True).data
        return Response(sorted(rows, key=lambda row: (row["deposit_date"], row["deposit_time"] or "")))


class CurrencyViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Currency.objects.all()
    serializer_class = CurrencySerializer
    permission_classes = [IsAuthenticated]


class CompanyViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Company.objects.all()
    serializer_class = CompanySerializer
    permission_classes = [IsAuthenticated]


class BankViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Bank.objects.all()
    serializer_class = BankSerializer
    permission_classes = [IsAuthenticated]


class NfeSampleViewSet(LoggingModelViewSet):
    queryset = NfeSample.objects.all().order_by("created_at")
    serializer_class = NfeSerializer
    permission_classes = [IsAdminOrReadOnly]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def get_queryset(self):
        return self._filter_by_year_month(super().get_queryset(), "created_at")


_CONTENT_TYPES = frozendict(
    {
        "pdf": "application/pdf",
        "png": "image/png",
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
    }
)


def _file_response(file_data, filename):
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else "pdf"
    content_type = _CONTENT_TYPES.get(ext, "application/octet-stream")
    response = HttpResponse(bytes(file_data), content_type=content_type)
    response["Content-Disposition"] = 'inline; filename="' + filename + '"'
    return response


class ExpenseFileView(APIView):
    permission_classes = [IsAuthenticated]
    model = Expense

    def get(self, request, pk, file_type):
        expense = get_object_or_404(self.model, pk=pk)
        if file_type == "receipt":
            file_data = expense.receipt_file
            filename = expense.receipt_filename
        elif file_type == "nfe":
            file_data = expense.nfe_file
            filename = expense.nfe_filename
        elif file_type == "payment":
            file_data = expense.payment_file
            filename = expense.payment_filename
        else:
            return Response(status=status.HTTP_404_NOT_FOUND)
        if not file_data:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return _file_response(file_data, filename or str(pk) + "_" + file_type + ".pdf")


class PersonalExpenseFileView(ExpenseFileView):
    model = PersonalExpense


class PersonalDepositFileView(APIView):
    permission_classes = [IsAuthenticated]

    @staticmethod
    def get(request, pk):
        deposit = get_object_or_404(PersonalDeposit, pk=pk)
        if not deposit.deposit_file:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return _file_response(deposit.deposit_file, deposit.deposit_filename or str(pk) + "_deposit.pdf")


class DepositFileView(APIView):
    permission_classes = [IsAuthenticated]

    @staticmethod
    def get(request, pk, file_type):
        deposit = get_object_or_404(Deposit, pk=pk)
        if file_type == "nfe":
            file_data = deposit.nfe_file
            filename = deposit.nfe_filename
        elif file_type == "invoice":
            file_data = deposit.invoice_file
            filename = deposit.invoice_filename
        elif file_type == "transaction":
            file_data = deposit.transaction_file
            filename = deposit.transaction_filename
        elif file_type == "conversion":
            file_data = deposit.conversion_file
            filename = deposit.conversion_filename
        else:
            return Response(status=status.HTTP_404_NOT_FOUND)
        if not file_data:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return _file_response(file_data, filename or str(pk) + "_" + file_type + ".pdf")


class TransferFileView(APIView):
    permission_classes = [IsAuthenticated]

    @staticmethod
    def get(request, pk):
        transfer = get_object_or_404(Transfer, pk=pk)
        if not transfer.transfer_file:
            return Response(status=status.HTTP_404_NOT_FOUND)
        return _file_response(transfer.transfer_file, transfer.transfer_filename or str(pk) + "_transfer.pdf")
