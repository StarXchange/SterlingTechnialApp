//@ts-nocheck
import { useMemo, useState } from "react";
import { Filter, Search } from "lucide-react";
import { Button } from "@/components/ui/new-button";
import { Input as NewInput } from "@/components/ui/new-input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/new-select";
import "../../quotations/quotes/Quotations.css";

type RenewalRecord = {
  policyNo: string;
  processDate: string;
  insured: string;
  renewalDate: string;
  sumInsured: number;
  grossPremium: number;
  broker: string;
  status: "PENDING" | "SENT" | "APPROVED";
};

// Mock data removed - will be replaced with real API data later
const renewalRecords: RenewalRecord[] = [];

const statusBadges: Record<RenewalRecord["status"], string> = {
  PENDING: "qtns-status-pending",
  SENT: "qtns-status-calculated",
  APPROVED: "qtns-status-converted",
};

const RenewalNoticeAdjustments = () => {
  const [searchFilter, setSearchFilter] = useState(false);
  const [criteria, setCriteria] = useState({
    searchField: "policyNo",
    searchValue: "",
    startDate: "",
    endDate: "",
    status: "all",
  });
  const [selectedPolicies, setSelectedPolicies] = useState<string[]>([]);

  const filteredRecords = useMemo(() => {
    return renewalRecords.filter((record) => {
      const matchesSearch = (() => {
        if (!criteria.searchValue.trim()) return true;
        const value = criteria.searchValue.toLowerCase();
        const fieldValue = (record as any)[criteria.searchField] ?? "";
        return String(fieldValue).toLowerCase().includes(value);
      })();

      const processDate = new Date(record.processDate);
      const afterStart = criteria.startDate
        ? processDate >= new Date(criteria.startDate)
        : true;
      const beforeEnd = criteria.endDate
        ? processDate <= new Date(criteria.endDate)
        : true;

      const matchesStatus =
        criteria.status === "all" || record.status === criteria.status;

      return matchesSearch && afterStart && beforeEnd && matchesStatus;
    });
  }, [criteria]);

  const allDisplayedSelected =
    filteredRecords.length > 0 &&
    filteredRecords.every((record) =>
      selectedPolicies.includes(record.policyNo)
    );

  const toggleSelectPolicy = (policyNo: string, shouldSelect: boolean) => {
    setSelectedPolicies((prev) => {
      if (shouldSelect) {
        return prev.includes(policyNo) ? prev : [...prev, policyNo];
      }
      return prev.filter((existing) => existing !== policyNo);
    });
  };

  const toggleSelectAll = (shouldSelect: boolean) => {
    if (shouldSelect) {
      setSelectedPolicies(filteredRecords.map((record) => record.policyNo));
      return;
    }
    setSelectedPolicies([]);
  };

  const handleClearFilters = () => {
    setCriteria({
      searchField: "policyNo",
      searchValue: "",
      startDate: "",
      endDate: "",
      status: "all",
    });
    setSelectedPolicies([]);
  };

  const formatDate = (value: string) =>
    new Date(value).toLocaleDateString("en-NG", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(value);

  return (
    <div className="qtns-container">
      <div className="qtns-header">
        <h1>Renewal Notice Adjustments</h1>
      </div>

      <div className="qtns-controls">
        <Collapsible open={searchFilter} onOpenChange={setSearchFilter}>
          <div className="border rounded-lg mb-2 bg-gray-50">
            <CollapsibleTrigger asChild>
              <div className="flex items-center justify-between p-4 cursor-pointer">
                <div className="flex items-center space-x-2">
                  <Filter className="h-4 w-4" />
                  <span className="text-sm font-medium">Search Filter</span>
                </div>
                <Checkbox checked={searchFilter} />
              </div>
            </CollapsibleTrigger>

            <CollapsibleContent>
              <div className="px-4 pb-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">
                      Where
                    </label>
                    <Select
                      value={criteria.searchField}
                      onValueChange={(value) =>
                        setCriteria((prev) => ({
                          ...prev,
                          searchField: value,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select field" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="policyNo">Policy No</SelectItem>
                        <SelectItem value="insured">Insured</SelectItem>
                        <SelectItem value="broker">Broker</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="lg:col-span-2">
                    <label className="text-sm text-gray-600 mb-1 block">
                      Contains
                    </label>
                    <NewInput
                      value={criteria.searchValue}
                      onChange={(e) =>
                        setCriteria((prev) => ({
                          ...prev,
                          searchValue: e.target.value,
                        }))
                      }
                      placeholder="Enter search value"
                    />
                  </div>

                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">
                      Between (From)
                    </label>
                    <NewInput
                      type="date"
                      value={criteria.startDate}
                      onChange={(e) =>
                        setCriteria((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">
                      And (To)
                    </label>
                    <NewInput
                      type="date"
                      value={criteria.endDate}
                      onChange={(e) =>
                        setCriteria((prev) => ({
                          ...prev,
                          endDate: e.target.value,
                        }))
                      }
                    />
                  </div>

                  <div>
                    <label className="text-sm text-gray-600 mb-1 block">
                      Status
                    </label>
                    <Select
                      value={criteria.status}
                      onValueChange={(value) =>
                        setCriteria((prev) => ({
                          ...prev,
                          status: value,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All</SelectItem>
                        <SelectItem value="PENDING">Pending</SelectItem>
                        <SelectItem value="SENT">View Notice Sent</SelectItem>
                        <SelectItem value="APPROVED">Approved</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <Button
                    className="w-full bg-[#2563eb] hover:bg-[#1d4ed8]"
                    onClick={() => setCriteria((prev) => ({ ...prev }))}
                  >
                    <Search className="w-4 h-4 mr-2" />
                    Apply
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleClearFilters}
                  >
                    Clear Filters
                  </Button>
                </div>
              </div>
            </CollapsibleContent>
          </div>
        </Collapsible>
      </div>

      <div className="qtns-table-container">
        {selectedPolicies.length > 0 && (
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-gray-600">
              {selectedPolicies.length} selected
            </span>
            <Button className="bg-[#7c3aed] hover:bg-[#6d28d9] text-white">
              Approve Selected
            </Button>
          </div>
        )}

        {/* Always show "No renewal notices found" since there's no data */}
        <div className="qtns-no-proposals">
          <p>No renewal notices found for the selected filters.</p>
        </div>
      </div>
    </div>
  );
};

export default RenewalNoticeAdjustments;