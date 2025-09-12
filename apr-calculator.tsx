"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown, ChevronUp, RotateCcw, Calculator, Info } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface CalculationResult {
  apr: number
  calculationType: string
  periodRate: number
  annualRate: number
  interest: number
  totalCost: number
  annualCost: number
  isValid: boolean
  errors: string[]
  steps: string[]
}

export default function APRCalculator() {
  const [loanAmount, setLoanAmount] = useState("")
  const [paymentAmount, setPaymentAmount] = useState("")
  const [paymentMethod, setPaymentMethod] = useState("")
  const [periodUnit, setPeriodUnit] = useState("")
  const [totalFees, setTotalFees] = useState("0")
  const [paidPeriods, setPaidPeriods] = useState("")
  const [totalPeriods, setTotalPeriods] = useState("")
  const [aprType, setAprType] = useState("current") // current or contract

  // 格式化數字輸入（加入千分位逗號）
  const formatNumberInput = (value: string): string => {
    // 移除所有非數字和小數點的字符
    const cleanValue = value.replace(/[^\d.]/g, '')
    
    // 如果是空字串，返回空字串
    if (!cleanValue) return ''
    
    // 分割整數和小數部分
    const [integerPart, decimalPart] = cleanValue.split('.')
    
    // 移除前導0，但保留單獨的0
    let cleanIntegerPart = integerPart || '0'
    if (cleanIntegerPart.length > 1) {
      cleanIntegerPart = cleanIntegerPart.replace(/^0+/, '') || '0'
    }
    
    // 為整數部分加入千分位逗號
    const formattedInteger = cleanIntegerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    
    // 重新組合
    return decimalPart !== undefined ? `${formattedInteger}.${decimalPart}` : formattedInteger
  }

  // 解析格式化的數字（移除逗號）
  const parseFormattedNumber = (value: string): string => {
    return value.replace(/,/g, '')
  }

  // 格式化數字顯示（整數時不顯示小數點）
  const formatDisplayNumber = (num: number): string => {
    if (Number.isInteger(num)) {
      return num.toLocaleString()
    }
    return num.toLocaleString()
  }

  const [result, setResult] = useState<CalculationResult>({
    apr: 0,
    calculationType: "",
    periodRate: 0,
    annualRate: 0,
    interest: 0,
    totalCost: 0,
    annualCost: 0,
    isValid: false,
    errors: [],
    steps: [],
  })

  const [showFormula, setShowFormula] = useState(false)
  const [showTerms, setShowTerms] = useState(false)

  const paymentMethods = [
    { value: "principal-interest", label: "本息攤還" },
    { value: "interest-only", label: "只還息" },
    { value: "principal-only", label: "只還本金" },
  ]

  const periodUnits = [
    { value: "day", label: "日", multiplier: 365 },
    { value: "week", label: "週", multiplier: 52 },
    { value: "month", label: "月", multiplier: 12 },
    { value: "year", label: "年", multiplier: 1 },
  ]

  const resetForm = () => {
    setLoanAmount("")
    setPaymentAmount("")
    setPaymentMethod("")
    setPeriodUnit("")
    setTotalFees("0")
    setPaidPeriods("")
    setTotalPeriods("")
    setAprType("current")
  }

  const validateInputs = () => {
    const errors: string[] = []

    if (!loanAmount || Number.parseFloat(parseFormattedNumber(loanAmount)) <= 0) {
      errors.push("請輸入有效的貸款金額")
    }
    if (!paymentAmount || Number.parseFloat(parseFormattedNumber(paymentAmount)) <= 0) {
      errors.push("請輸入有效的每期還款金額")
    }
    if (!paymentMethod) {
      errors.push("請選擇還款方式")
    }
    if (!periodUnit) {
      errors.push("請選擇還款期數單位")
    }
    if (totalFees === "" || Number.parseFloat(parseFormattedNumber(totalFees)) < 0) {
      errors.push("請輸入各項費用總金額（無則填0）")
    }

    // 修正期數驗證：已繳期數可為0
    if ((paymentMethod === "principal-interest" && aprType === "current") || paymentMethod === "interest-only") {
      if (paidPeriods === "" || Number.parseInt(paidPeriods) < 0) {
        errors.push("請輸入已繳期數（可為0）")
      }
    } else {
      if (!totalPeriods || Number.parseInt(totalPeriods) <= 0) {
        errors.push("請輸入貸款總期數")
      }
    }

    return errors
  }

  const calculateAPR = () => {
    const errors = validateInputs()
    if (errors.length > 0) {
      setResult((prev) => ({ ...prev, isValid: false, errors, steps: [] }))
      return
    }

    const loan = Number.parseFloat(parseFormattedNumber(loanAmount))
    const payment = Number.parseFloat(parseFormattedNumber(paymentAmount))
    const fees = Number.parseFloat(parseFormattedNumber(totalFees))
    const unit = periodUnits.find((u) => u.value === periodUnit)
    const multiplier = unit?.multiplier || 1

    // 根據還款方式確定期數
    let periods = 0
    if ((paymentMethod === "principal-interest" && aprType === "current") || paymentMethod === "interest-only") {
      periods = Number.parseInt(paidPeriods) || 1
    } else {
      periods = Number.parseInt(totalPeriods) || 1
    }

    const steps: string[] = []

    // 步驟一：計算總繳金額
    const totalPayment = payment * periods
    steps.push(`步驟一：計算總繳金額`)
    steps.push(`總繳金額 = 每期還款金額 × 總期數`)
    steps.push(`總繳金額 = ${formatDisplayNumber(payment)} × ${periods}`)
    steps.push(`總繳金額 = ${formatDisplayNumber(totalPayment)} 元`)
    steps.push(``)

    // 步驟二：計算貸款本金加費用
    const loanPlusFees = loan + fees
    steps.push(`步驟二：計算貸款本金加費用`)
    steps.push(`貸款本金 + 各項費用 = ${formatDisplayNumber(loan)} + ${formatDisplayNumber(fees)}`)
    steps.push(`貸款本金 + 各項費用 = ${formatDisplayNumber(loanPlusFees)} 元`)
    steps.push(``)

    // 防呆檢查：避免不合理的數值
    const validationErrors: string[] = []
    const actualLoanAmount = loan - fees // 實拿總額 = 借款總額 - 各項費用總金額
    
    if (actualLoanAmount <= 0) {
      validationErrors.push("各項費用不可大於或等於貸款金額，請檢查輸入數值")
    }
    
    if (totalPayment < actualLoanAmount) {
      validationErrors.push("總繳金額小於實拿總額，請檢查輸入數值是否正確")
    }
    
    if (periods <= 0) {
      validationErrors.push("期數必須大於0")
    }
    
    if (validationErrors.length > 0) {
      setResult({
        apr: 0,
        calculationType: "",
        periodRate: 0,
        annualRate: 0,
        interest: 0,
        totalCost: 0,
        annualCost: 0,
        isValid: false,
        errors: validationErrors,
        steps: [],
      })
      return
    }

    // 步驟三：計算總利息
    const totalInterest = payment * periods - loan
    steps.push(`步驟三：計算總利息`)
    steps.push(`總利息 = (每期還款 × 還款期數) - 借款總額`)
    steps.push(`總利息 = (${formatDisplayNumber(payment)} × ${periods}) - ${formatDisplayNumber(loan)}`)
    steps.push(`總利息 = ${formatDisplayNumber(payment * periods)} - ${formatDisplayNumber(loan)}`)
    steps.push(`總利息 = ${formatDisplayNumber(totalInterest)} 元`)
    steps.push(``)

    // 步驟四：計算總成本
    const totalCost = totalInterest + fees
    steps.push(`步驟四：計算總成本`)
    steps.push(`總成本 = 總利息 + 各項費用總金額`)
    steps.push(`總成本 = ${formatDisplayNumber(totalInterest)} + ${formatDisplayNumber(fees)}`)
    steps.push(`總成本 = ${formatDisplayNumber(totalCost)} 元`)
    steps.push(``)

    // 步驟五：計算總費用率
    const totalCostRate = (totalCost / actualLoanAmount) * 100
    steps.push(`步驟五：計算總費用率`)
    steps.push(`實拿總額 = 借款總額 - 各項費用總金額`)
    steps.push(`實拿總額 = ${formatDisplayNumber(loan)} - ${formatDisplayNumber(fees)} = ${formatDisplayNumber(actualLoanAmount)} 元`)
    steps.push(`總費用率 = (總成本 ÷ 實拿總額) × 100%`)
    steps.push(`總費用率 = (${formatDisplayNumber(totalCost)} ÷ ${formatDisplayNumber(actualLoanAmount)}) × 100%`)
    steps.push(`總費用率 = ${totalCostRate.toFixed(4)}%`)
    steps.push(``)

    // 步驟六：計算總費用年百分率
    const apr = (totalCostRate / periods) * multiplier
    steps.push(`步驟六：計算總費用年百分率`)
    steps.push(`總費用年百分率 = (總費用率 ÷ 總期數) × 年化倍數`)
    steps.push(`總費用年百分率 = (${totalCostRate.toFixed(4)}% ÷ ${periods}) × ${multiplier}`)
    steps.push(`總費用年百分率 = ${(totalCostRate / periods).toFixed(4)}% × ${multiplier}`)
    steps.push(`總費用年百分率 = ${apr.toFixed(4)}%`)
    
    // 計算其他顯示數值
    const periodRate = (payment / loan) * 100

    // APR合理性檢查
    if (apr < 0) {
      setResult({
        apr: apr, // 保留負值以供顯示
        calculationType: `${periods}期${unit?.label}還款`,
        periodRate,
        annualRate: apr,
        interest: totalInterest,
        totalCost: totalCost,
        annualCost: totalCost * (multiplier / periods),
        isValid: false,
        errors: ["⚠️ 我們偵測到出現負的APR值\n\n可能產出為負值，可能原因如下：\n• 每期還款金額過低，無法涵蓋利息和本金\n• 期數設定錯誤（如將月數當成年數輸入）\n• 各項費用設定過高，導致實際利息為負\n\n請檢查並修正輸入值"],
        steps,
      })
      return
    }
    
    if (apr > 100) {
      steps.push(``)
      steps.push(`⚠️ 警告：APR超過100%，請確認輸入數值是否正確`)
    }

    setResult({
      apr,
      calculationType: `${periods}期${unit?.label}還款`,
      periodRate,
      annualRate: apr,
      interest: totalInterest,
      totalCost: totalCost,
      annualCost: totalCost * (multiplier / periods), // 年度成本
      isValid: true,
      errors: [],
      steps,
    })
  }

  useEffect(() => {
    calculateAPR()
  }, [loanAmount, paymentAmount, paymentMethod, periodUnit, totalFees, paidPeriods, totalPeriods, aprType])

  const shouldShowAprType = paymentMethod === "principal-interest"
  const shouldShowPaidPeriods =
    (paymentMethod === "principal-interest" && aprType === "current") || paymentMethod === "interest-only"
  const shouldShowTotalPeriods =
    (paymentMethod === "principal-interest" && aprType === "contract") || paymentMethod === "principal-only"

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">貸款總費用年百分率計算機</h1>
          <p className="text-gray-600">自動計算APR，幫助您了解貸款的真實成本</p>
          <div className="mt-4 space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h3 className="text-lg font-semibold text-blue-900 mb-2">什麼是APR？</h3>
              <p className="text-blue-800 text-sm mb-2">
                APR（總費用年百分率）是包含利息及各項費用的年化利率，能真實反映貸款成本，比單純的利率更準確。
              </p>
              <div className="text-blue-700 text-xs">
                <strong>參考利率範圍：</strong>房屋貸款約2-3%、信用貸款約6-15%、信用卡循環利率約15%
              </div>
            </div>
            
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* 左側：輸入表單 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                貸款資料輸入
              </CardTitle>
              <CardDescription>請填入相關資訊，系統將自動計算總費用年百分率</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="loanAmount">貸款金額（元）*</Label>
                  <Input
                    id="loanAmount"
                    type="text"
                    placeholder="請輸入貸款金額"
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(formatNumberInput(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="paymentAmount">每期還款金額（元）*</Label>
                  <Input
                    id="paymentAmount"
                    type="text"
                    placeholder="請輸入每期還款金額"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(formatNumberInput(e.target.value))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="paymentMethod">還款方式*</Label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger>
                      <SelectValue placeholder="請選擇還款方式" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods.map((method) => (
                        <SelectItem key={method.value} value={method.value}>
                          {method.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="periodUnit">還款期數單位*</Label>
                  <Select value={periodUnit} onValueChange={setPeriodUnit}>
                    <SelectTrigger>
                      <SelectValue placeholder="請選擇期數單位" />
                    </SelectTrigger>
                    <SelectContent>
                      {periodUnits.map((unit) => (
                        <SelectItem key={unit.value} value={unit.value}>
                          {unit.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {shouldShowAprType && (
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="aprType">計算類型*</Label>
                    <Select value={aprType} onValueChange={setAprType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="current">當下總費用率</SelectItem>
                        <SelectItem value="contract">合約期間總費用率</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  {/* 計算類型說明 */}
                  {aprType && (
                    <div className="p-3 bg-gray-50 rounded-lg border text-sm">
                      {aprType === "current" ? (
                        <div>
                          <div className="font-medium text-gray-800 mb-1">當下總費用率</div>
                          <div className="text-gray-600 mb-2">適用於不了解債務期數，或是債務只繳利息狀況</div>
                          <div className="text-gray-500 text-xs">例如：高利債務、日日會</div>
                        </div>
                      ) : (
                        <div>
                          <div className="font-medium text-gray-800 mb-1">合約期間總費用率</div>
                          <div className="text-gray-600 mb-2">適用於已知債務期限</div>
                          <div className="text-gray-500 text-xs">例如：信用貸款、融資公司貸款等</div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="totalFees">各項費用總金額（元）*</Label>
                <Input
                  id="totalFees"
                  type="text"
                  placeholder="無則填0"
                  value={totalFees}
                  onChange={(e) => setTotalFees(formatNumberInput(e.target.value))}
                />
              </div>

              {shouldShowPaidPeriods && (
                <div className="space-y-2">
                  <Label htmlFor="paidPeriods">已繳期數*（可為0）</Label>
                  <Input
                    id="paidPeriods"
                    type="number"
                    placeholder="請輸入已繳期數，可為0"
                    value={paidPeriods}
                    onChange={(e) => setPaidPeriods(e.target.value)}
                    min="0"
                  />
                </div>
              )}

              {shouldShowTotalPeriods && (
                <div className="space-y-2">
                  <Label htmlFor="totalPeriods">貸款總期數*</Label>
                  <Input
                    id="totalPeriods"
                    type="number"
                    placeholder="請輸入貸款總期數"
                    value={totalPeriods}
                    onChange={(e) => setTotalPeriods(e.target.value)}
                  />
                </div>
              )}

              <Button onClick={resetForm} variant="outline" className="w-full bg-transparent">
                <RotateCcw className="h-4 w-4 mr-2" />
                重置表單
              </Button>
            </CardContent>
          </Card>

          {/* 右側：計算結果 */}
          <div className="space-y-6">
            {/* 錯誤提示 */}
            {!result.isValid && result.errors.length > 0 && (
              <Alert className={result.apr < 0 ? "border-red-200 bg-red-50" : ""}>
                <Info className={`h-4 w-4 ${result.apr < 0 ? "text-red-600" : ""}`} />
                <AlertDescription className={result.apr < 0 ? "text-red-800" : ""}>
                  <ul className="list-disc list-inside space-y-1">
                    {result.errors.map((error, index) => (
                      <li key={index} className="whitespace-pre-line">{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {/* 主要結果 */}
            <Card className={result.apr < 0 ? "bg-red-50 border-red-200" : "bg-blue-50 border-blue-200"}>
              <CardHeader>
                <CardTitle className={result.apr < 0 ? "text-red-900" : "text-blue-900"}>總費用年百分率 (APR)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className={`text-4xl font-bold mb-2 ${result.apr < 0 ? "text-red-600" : "text-blue-600"}`}>
                    {(result.isValid || result.apr < 0) ? `${result.apr.toFixed(4)}%` : "---"}
                  </div>
                  <div className={`text-sm ${result.apr < 0 ? "text-red-700" : "text-blue-700"}`}>
                    計算類型：{(result.isValid || result.apr < 0) ? result.calculationType : "請完整填入資料"}
                  </div>
                  {(result.isValid || result.apr < 0) && result.periodRate > 0 && (
                    <div className={`text-sm mt-2 ${result.apr < 0 ? "text-red-600" : "text-blue-600"}`}>
                      當期利率：{result.periodRate.toFixed(4)}%
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* 計算摘要 */}
            {(result.isValid || result.apr < 0) && (
              <Card>
                <CardHeader>
                  <CardTitle>計算摘要</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-gray-600">貸款金額</div>
                      <div className="font-semibold">{formatDisplayNumber(Number.parseFloat(parseFormattedNumber(loanAmount)))} 元</div>
                    </div>
                    <div>
                      <div className="text-gray-600">每期還款</div>
                      <div className="font-semibold">{formatDisplayNumber(Number.parseFloat(parseFormattedNumber(paymentAmount)))} 元</div>
                    </div>
                    <div>
                      <div className="text-gray-600">總繳金額</div>
                      <div className="font-semibold">
                        {formatDisplayNumber(Number.parseFloat(parseFormattedNumber(paymentAmount)) * 
                          (((paymentMethod === "principal-interest" && aprType === "current") || paymentMethod === "interest-only") 
                            ? Number.parseInt(paidPeriods) || 1 
                            : Number.parseInt(totalPeriods) || 1)
                        )} 元
                      </div>
                    </div>
                    <div>
                      <div className="text-gray-600">總利息</div>
                      <div className="font-semibold">{formatDisplayNumber(result.interest)} 元</div>
                    </div>
                    <div>
                      <div className="text-gray-600">各項費用</div>
                      <div className="font-semibold">{formatDisplayNumber(Number.parseFloat(parseFormattedNumber(totalFees)))} 元</div>
                    </div>
                    <div>
                      <div className="text-gray-600">總利息和費用</div>
                      <div className="font-semibold">{formatDisplayNumber(result.totalCost)} 元</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 詳細計算歷程 */}
            {(result.isValid || result.apr < 0) && result.steps.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>詳細計算歷程</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <pre className="text-sm whitespace-pre-wrap font-mono">{result.steps.join("\n")}</pre>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {/* 說明區域 */}
        <div className="mt-8 space-y-4">
          <Collapsible open={showFormula} onOpenChange={setShowFormula}>
            <CollapsibleTrigger asChild>
              <Button variant="outline" className="w-full justify-between bg-transparent">
                計算公式說明
                {showFormula ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <Card className="mt-2">
                <CardContent className="pt-6">
                  <div className="space-y-6 text-sm">
                    <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                      <h4 className="font-semibold mb-3 text-blue-900">APR 計算公式</h4>
                      <div className="bg-white p-3 rounded border">
                        <code className="text-blue-800 font-mono text-sm">
                          APR = (總費用率 ÷ 總期數) × 年化倍數
                        </code>
                      </div>
                      <p className="text-blue-700 text-xs mt-2">
                        其中：總費用率 = (總成本 ÷ 實拿總額) × 100%
                      </p>
                    </div>
                    
                    <div>
                      <h4 className="font-semibold mb-3">詳細計算步驟：</h4>
                      <div className="space-y-3">
                        <div className="flex items-start gap-3">
                          <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-semibold">1</div>
                          <div>
                            <strong>計算總繳金額</strong>
                            <br />
                            <code className="bg-gray-100 px-2 py-1 rounded text-xs mt-1 inline-block">
                              總繳金額 = 每期還款金額 × 總期數
                            </code>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3">
                          <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-semibold">2</div>
                          <div>
                            <strong>計算總利息</strong>
                            <br />
                            <code className="bg-gray-100 px-2 py-1 rounded text-xs mt-1 inline-block">
                              總利息 = 總繳金額 - 借款總額
                            </code>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3">
                          <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-semibold">3</div>
                          <div>
                            <strong>計算總成本</strong>
                            <br />
                            <code className="bg-gray-100 px-2 py-1 rounded text-xs mt-1 inline-block">
                              總成本 = 總利息 + 各項費用總金額
                            </code>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3">
                          <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-semibold">4</div>
                          <div>
                            <strong>計算總費用率</strong>
                            <br />
                            <code className="bg-gray-100 px-2 py-1 rounded text-xs mt-1 inline-block">
                              實拿總額 = 借款總額 - 各項費用總金額
                            </code>
                            <br />
                            <code className="bg-gray-100 px-2 py-1 rounded text-xs mt-1 inline-block">
                              總費用率 = (總成本 ÷ 實拿總額) × 100%
                            </code>
                          </div>
                        </div>
                        
                        <div className="flex items-start gap-3">
                          <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-semibold">5</div>
                          <div>
                            <strong>計算總費用年百分率</strong>
                            <br />
                            <code className="bg-gray-100 px-2 py-1 rounded text-xs mt-1 inline-block">
                              總費用年百分率 = (總費用率 ÷ 總期數) × 年化倍數
                            </code>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-yellow-50 p-3 rounded border-l-4 border-yellow-400">
                      <p className="text-yellow-800 text-xs">
                        <strong>注意：</strong>此公式適用於固定還款金額的貸款類型。
                        年化倍數根據期數單位調整：日365、週52、月12、年1。
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>

          <Collapsible open={showTerms} onOpenChange={setShowTerms}>
            <CollapsibleTrigger asChild>
              <Button variant="outline" className="w-full justify-between bg-transparent">
                專有名詞解釋
                {showTerms ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <Card className="mt-2">
                <CardContent className="pt-6">
                  <div className="space-y-4 text-sm">
                    <div>
                      <h4 className="font-semibold text-blue-900">總費用年百分率 (APR)</h4>
                      <p className="text-gray-600 mb-2">
                        包含利息及各項相關費用的年化百分率，用於比較不同貸款商品的真實成本。
                      </p>
                      <div className="bg-yellow-50 p-3 rounded border-l-4 border-yellow-400">
                        <p className="text-yellow-800 text-xs">
                          <strong>為什麼需要APR？</strong><br/>
                          • 單看利率可能被誤導，因為不包含手續費、開辦費等成本<br/>
                          • APR能完整呈現借款的真實年化成本<br/>
                          • 方便比較不同銀行或貸款商品的優劣
                        </p>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold">APR vs 當期利率</h4>
                      <p className="text-gray-600">
                        <strong>當期利率</strong>：僅計算利息成本，不含其他費用<br/>
                        <strong>APR</strong>：包含所有成本的完整年化利率，通常高於當期利率
                      </p>
                    </div>
                    <div>
                      <h4 className="font-semibold">本息攤還</h4>
                      <p className="text-gray-600">
                        每期償還固定金額，包含本金及利息，隨著時間本金比例增加，利息比例減少。
                      </p>
                    </div>
                    <div>
                      <h4 className="font-semibold">只還息</h4>
                      <p className="text-gray-600">每期只償還利息，本金在到期時一次償還。</p>
                    </div>
                    <div>
                      <h4 className="font-semibold">當下總費用率</h4>
                      <p className="text-gray-600 mb-2">以目前已繳期數計算的年化費用率，適用於已開始還款的貸款。</p>
                      <div className="bg-blue-50 p-2 rounded text-xs">
                        <p className="font-medium text-blue-800">建議使用情境：</p>
                        <p className="text-blue-700">• 不了解債務期數的情況</p>
                        <p className="text-blue-700">• 債務只繳利息狀況</p>
                        <p className="text-blue-600">例如：高利債務、日日會</p>
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold">合約期間總費用率</h4>
                      <p className="text-gray-600 mb-2">以整個合約期間計算的年化費用率，適用於評估完整貸款成本。</p>
                      <div className="bg-green-50 p-2 rounded text-xs">
                        <p className="font-medium text-green-800">建議使用情境：</p>
                        <p className="text-green-700">• 已知債務期限的情況</p>
                        <p className="text-green-600">例如：信用貸款、融資公司貸款等</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </div>
    </div>
  )
}
