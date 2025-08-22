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
  const [totalFees, setTotalFees] = useState("")
  const [paidPeriods, setPaidPeriods] = useState("")
  const [totalPeriods, setTotalPeriods] = useState("")
  const [aprType, setAprType] = useState("current") // current or contract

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
    setTotalFees("")
    setPaidPeriods("")
    setTotalPeriods("")
    setAprType("current")
  }

  const validateInputs = () => {
    const errors: string[] = []

    if (!loanAmount || Number.parseFloat(loanAmount) <= 0) {
      errors.push("請輸入有效的借款總額")
    }
    if (!paymentAmount || Number.parseFloat(paymentAmount) <= 0) {
      errors.push("請輸入有效的每期還款金額")
    }
    if (!paymentMethod) {
      errors.push("請選擇還款方式")
    }
    if (!periodUnit) {
      errors.push("請選擇還款期數單位")
    }
    if (totalFees === "" || Number.parseFloat(totalFees) < 0) {
      errors.push("請輸入各項費用總金額（無則填0）")
    }

    // 簡化期數驗證
    if ((paymentMethod === "principal-interest" && aprType === "current") || paymentMethod === "interest-only") {
      if (!paidPeriods || Number.parseInt(paidPeriods) <= 0) {
        errors.push("請輸入已繳期數")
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

    const loan = Number.parseFloat(loanAmount)
    const payment = Number.parseFloat(paymentAmount)
    const fees = Number.parseFloat(totalFees)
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

    // 步驟一：計算總利息
    const totalInterest = payment * periods - loan
    steps.push(`步驟一：計算總利息`)
    steps.push(`總利息 = (每期還款 × 還款期數) - 借款總額`)
    steps.push(`總利息 = (${payment.toLocaleString()} × ${periods}) - ${loan.toLocaleString()}`)
    steps.push(`總利息 = ${(payment * periods).toLocaleString()} - ${loan.toLocaleString()}`)
    steps.push(`總利息 = ${totalInterest.toLocaleString()} 元`)
    steps.push(``)

    // 步驟二：計算總成本
    const totalCost = totalInterest + fees
    steps.push(`步驟二：計算總成本`)
    steps.push(`總成本 = 總利息 + 各項費用總金額`)
    steps.push(`總成本 = ${totalInterest.toLocaleString()} + ${fees.toLocaleString()}`)
    steps.push(`總成本 = ${totalCost.toLocaleString()} 元`)
    steps.push(``)

    // 步驟三：計算總費用率
    const actualLoanAmount = loan - fees // 修正：實拿總額 = 借款總額 - 各項費用總金額
    const totalCostRate = (totalCost / actualLoanAmount) * 100
    steps.push(`步驟三：計算總費用率`)
    steps.push(`實拿總額 = 借款總額 - 各項費用總金額`)
    steps.push(
      `實拿總額 = ${loan.toLocaleString()} - ${fees.toLocaleString()} = ${actualLoanAmount.toLocaleString()} 元`,
    )
    steps.push(`總費用率 = (總成本 ÷ 實拿總額) × 100%`)
    steps.push(`總費用率 = (${totalCost.toLocaleString()} ÷ ${actualLoanAmount.toLocaleString()}) × 100%`)
    steps.push(`總費用率 = ${totalCostRate.toFixed(4)}%`)
    steps.push(``)

    // 步驟四：計算總費用年百分率
    const apr = (totalCostRate / periods) * multiplier
    steps.push(`步驟四：計算總費用年百分率`)
    steps.push(`總費用年百分率 = (總費用率 ÷ 總期數) × 年化倍數`)
    steps.push(`總費用年百分率 = (${totalCostRate.toFixed(4)}% ÷ ${periods}) × ${multiplier}`)
    steps.push(`總費用年百分率 = ${(totalCostRate / periods).toFixed(4)}% × ${multiplier}`)
    steps.push(`總費用年百分率 = ${apr.toFixed(4)}%`)

    // 計算當期利率（用於顯示）
    const periodRate = (payment / loan) * 100

    setResult({
      apr,
      calculationType: `${periods}期${unit?.label}還款`,
      periodRate,
      annualRate: apr, // 年化利率就是APR
      interest: totalInterest,
      totalCost,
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
          <h1 className="text-3xl font-bold text-gray-900 mb-2">債務總費用年百分率計算機</h1>
          <p className="text-gray-600">自動計算APR，支援多種還款方式與期數單位</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* 左側：輸入表單 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                債務資料輸入
              </CardTitle>
              <CardDescription>請填入相關資訊，系統將自動計算總費用年百分率</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="loanAmount">借款總額（元）*</Label>
                  <Input
                    id="loanAmount"
                    type="number"
                    placeholder="請輸入借款總額"
                    value={loanAmount}
                    onChange={(e) => setLoanAmount(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="paymentAmount">每期還款金額（元）*</Label>
                  <Input
                    id="paymentAmount"
                    type="number"
                    placeholder="請輸入每期還款金額"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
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
              )}

              <div className="space-y-2">
                <Label htmlFor="totalFees">各項費用總金額（元）*</Label>
                <Input
                  id="totalFees"
                  type="number"
                  placeholder="無則填0"
                  value={totalFees}
                  onChange={(e) => setTotalFees(e.target.value)}
                />
              </div>

              {shouldShowPaidPeriods && (
                <div className="space-y-2">
                  <Label htmlFor="paidPeriods">已繳期數*</Label>
                  <Input
                    id="paidPeriods"
                    type="number"
                    placeholder="請輸入已繳期數"
                    value={paidPeriods}
                    onChange={(e) => setPaidPeriods(e.target.value)}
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
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  <ul className="list-disc list-inside space-y-1">
                    {result.errors.map((error, index) => (
                      <li key={index}>{error}</li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {/* 主要結果 */}
            <Card className="bg-blue-50 border-blue-200">
              <CardHeader>
                <CardTitle className="text-blue-900">總費用年百分率 (APR)</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className="text-4xl font-bold text-blue-600 mb-2">
                    {result.isValid ? `${result.apr.toFixed(4)}%` : "---"}
                  </div>
                  <div className="text-sm text-blue-700">
                    計算類型：{result.isValid ? result.calculationType : "請完整填入資料"}
                  </div>
                  {result.isValid && result.periodRate > 0 && (
                    <div className="text-sm text-blue-600 mt-2">當期利率：{result.periodRate.toFixed(4)}%</div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* 計算摘要 */}
            {result.isValid && (
              <Card>
                <CardHeader>
                  <CardTitle>計算摘要</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-gray-600">借款總額</div>
                      <div className="font-semibold">{Number.parseFloat(loanAmount).toLocaleString()} 元</div>
                    </div>
                    <div>
                      <div className="text-gray-600">每期還款</div>
                      <div className="font-semibold">{Number.parseFloat(paymentAmount).toLocaleString()} 元</div>
                    </div>
                    <div>
                      <div className="text-gray-600">利息</div>
                      <div className="font-semibold">{result.interest.toLocaleString()} 元</div>
                    </div>
                    <div>
                      <div className="text-gray-600">各項費用</div>
                      <div className="font-semibold">{Number.parseFloat(totalFees).toLocaleString()} 元</div>
                    </div>
                    <div>
                      <div className="text-gray-600">總成本</div>
                      <div className="font-semibold">{result.totalCost.toLocaleString()} 元</div>
                    </div>
                    <div>
                      <div className="text-gray-600">年度成本</div>
                      <div className="font-semibold">{result.annualCost.toLocaleString()} 元</div>
                    </div>
                    <div>
                      <div className="text-gray-600">實拿總額</div>
                      <div className="font-semibold">
                        {(Number.parseFloat(loanAmount) - Number.parseFloat(totalFees)).toLocaleString()} 元
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 詳細計算歷程 */}
            {result.isValid && result.steps.length > 0 && (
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
                  <div className="space-y-4 text-sm">
                    <div>
                      <h4 className="font-semibold mb-2">統一計算步驟：</h4>
                      <ol className="list-decimal list-inside space-y-2 ml-4">
                        <li>
                          <strong>計算總利息</strong>
                          <br />
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                            總利息 = (每期還款 × 還款期數) - 借款總額
                          </code>
                        </li>
                        <li>
                          <strong>計算總成本</strong>
                          <br />
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                            總成本 = 總利息 + 各項費用總金額
                          </code>
                        </li>
                        <li>
                          <strong>計算總費用率</strong>
                          <br />
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                            實拿總額 = 借款總額 - 各項費用總金額
                          </code>
                          <br />
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                            總費用率 = (總成本 ÷ 實拿總額) × 100%
                          </code>
                        </li>
                        <li>
                          <strong>計算總費用年百分率</strong>
                          <br />
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                            總費用年百分率 = (總費用率 ÷ 總期數) × 年化倍數
                          </code>
                          <br />
                          <span className="text-gray-600 text-xs">年化倍數：日365、週52、月12、年</span>
                        </li>
                      </ol>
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
                      <h4 className="font-semibold">總費用年百分率 (APR)</h4>
                      <p className="text-gray-600">
                        包含利息及各項相關費用的年化百分率，用於比較不同貸款商品的真實成本。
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
                      <h4 className="font-semibold">只還本金</h4>
                      <p className="text-gray-600">每期只償還本金，利息在到期時一次償還。</p>
                    </div>
                    <div>
                      <h4 className="font-semibold">當下總費用率</h4>
                      <p className="text-gray-600">以目前的還款狀況計算的年化費用率。</p>
                    </div>
                    <div>
                      <h4 className="font-semibold">合約期間總費用率</h4>
                      <p className="text-gray-600">以整個合約期間計算的年化費用率。</p>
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
