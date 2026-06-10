//@ts-nocheck
import { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import CreatableSelect from "react-select/creatable";
import { components } from "react-select";
import { toast } from "sonner";
import { getProposalByNumber, fetchProposals } from "../../features/reducers/quoteReducers/quotationSlice"

// Custom Menu component for table layout
const MenuList = (props) => {
  return (
    <components.MenuList {...props}>
      <div className="sticky top-0 bg-gray-100 border-b border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600">
        <div className="grid grid-cols-12 gap-2">
          <div className="col-span-3">Proposal No.</div>
          <div className="col-span-4">Insured Name</div>
          <div className="col-span-2">Business Type</div>
          <div className="col-span-1 text-right">Sum Insured</div>
          <div className="col-span-1 text-right">Premium</div>
          <div className="col-span-1">Status</div>
        </div>
      </div>
      {props.children}
    </components.MenuList>
  );
};

// Custom Option component for table rows
const Option = (props) => {
  const { data } = props;
  return (
    <components.Option {...props}>
      <div className="grid grid-cols-12 gap-2 items-center py-2 hover:bg-indigo-50 cursor-pointer">
        <div className="col-span-3 font-mono text-sm text-gray-900">
          {data.proposalNo || "N/A"}
        </div>
        <div className="col-span-4">
          <div className="font-medium text-gray-900">{data.clientName || "Unknown"}</div>
          <div className="text-xs text-gray-500">{data.clientEmail || ""}</div>
        </div>
        <div className="col-span-2">
          <div className="text-sm text-gray-700">{data.businessType || "N/A"}</div>
          <div className="text-xs text-gray-500">{data.subclass || ""}</div>
        </div>
        <div className="col-span-1 text-right">
          <div className="text-sm font-medium text-gray-900">
            ₦{parseFloat(data.sumInsured || 0).toLocaleString()}
          </div>
        </div>
        <div className="col-span-1 text-right">
          <div className="text-sm font-medium text-indigo-600">
            ₦{parseFloat(data.premium || 0).toLocaleString()}
          </div>
        </div>
        <div className="col-span-1">
          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
            data.status === "CALCULATED" ? "bg-green-100 text-green-800" :
            data.status === "PENDING" ? "bg-yellow-100 text-yellow-800" :
            data.status === "CONVERTED" ? "bg-blue-100 text-blue-800" :
            "bg-gray-100 text-gray-800"
          }`}>
            {data.status || "DRAFT"}
          </span>
        </div>
      </div>
    </components.Option>
  );
};

const ConvertQuotes = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { proposals, loading: reduxLoading } = useSelector((state) => state.quotations);
  
  const [searchInput, setSearchInput] = useState("");
  const [isNavigating, setIsNavigating] = useState(false);

  // Helper function to get full name from proposal
  const getFullName = (quote) => {
    const firstName = quote.insFirstname || "";
    const lastName = quote.insSurname || "";
    const otherNames = quote.insOthernames || "";
    const party = quote.party || "";
    
    if (firstName && lastName) {
      return `${firstName} ${lastName}`.trim();
    }
    if (firstName && otherNames) {
      return `${firstName} ${otherNames}`.trim();
    }
    if (lastName && otherNames) {
      return `${lastName} ${otherNames}`.trim();
    }
    if (party) return party;
    return firstName || lastName || "Unknown";
  };

  // Convert proposals to dropdown options format
  const quoteOptions = useMemo(() => {
    if (!proposals || !proposals.length) return [];
    
    return proposals
      .filter((quote) => quote && quote.proposalNo)
      .map((quote) => ({
        value: quote.proposalNo,
        label: `${quote.proposalNo} - ${getFullName(quote)}`,
        proposalNo: quote.proposalNo,
        clientName: getFullName(quote),
        clientFirstName: quote.insFirstname || "",
        clientLastName: quote.insSurname || "",
        clientEmail: quote.insEmail || "",
        clientPhone: quote.insMobilePhone || "",
        businessType: quote.riskID || "",
        subclass: quote.subRisk || "",
        sumInsured: quote.sumInsured || 0,
        premium: quote.grossPremium || 0,
        effectiveDate: quote.startDate || "",
        expiryDate: quote.endDate || "",
        status: quote.transSTATUS || "",
        originalData: quote,
      }));
  }, [proposals]);

  // Search quotations when user types
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (searchInput && searchInput.length >= 2) {
        const isProposalNumber = /[a-zA-Z]/.test(searchInput) && /\d/.test(searchInput);
        
        if (isProposalNumber && searchInput.length >= 10) {
          dispatch(getProposalByNumber(searchInput));
        } else {
          dispatch(fetchProposals({
            page: 1,
            pageSize: 50,
            sortBy: "TransDate",
            sortDirection: "DESC",
          }));
        }
      }
    }, 500);

    return () => clearTimeout(delayDebounce);
  }, [searchInput, dispatch]);

  // Handle quote selection - navigate directly to EditProposal page
  const handleQuoteSelect = (option) => {
    if (!option) {
      setSearchInput("");
      return;
    }
    
    const proposalNo = option.proposalNo || option.value;
    if (!proposalNo) {
      toast.error("Invalid quotation data");
      return;
    }
    
    setIsNavigating(true);
    navigate(`/quotations/edit/${encodeURIComponent(proposalNo)}`);
  };

  // Handle manual input (when user types a proposal number and presses Enter)
  const handleCreateOption = async (inputValue) => {
    setIsNavigating(true);
    try {
      const result = await dispatch(getProposalByNumber(inputValue)).unwrap();
      if (result && result.proposalNo) {
        navigate(`/quotations/edit/${encodeURIComponent(result.proposalNo)}`);
      } else {
        toast.error(`Quotation ${inputValue} not found`);
        setIsNavigating(false);
      }
    } catch (error) {
      toast.error(`Quotation ${inputValue} not found`);
      setIsNavigating(false);
    }
  };

  // Filter proposals client-side based on search input
  const filteredOptions = useMemo(() => {
    if (!searchInput || searchInput.length < 2) return [];
    
    const searchLower = searchInput.toLowerCase().trim();
    
    return quoteOptions.filter((quote) => {
      const matchesProposalNo = quote.proposalNo && quote.proposalNo.toLowerCase().includes(searchLower);
      const matchesFullName = quote.clientName && quote.clientName.toLowerCase().includes(searchLower);
      const matchesFirstName = quote.clientFirstName && quote.clientFirstName.toLowerCase().includes(searchLower);
      const matchesLastName = quote.clientLastName && quote.clientLastName.toLowerCase().includes(searchLower);
      const matchesEmail = quote.clientEmail && quote.clientEmail.toLowerCase().includes(searchLower);
      const matchesPhone = quote.clientPhone && quote.clientPhone.toLowerCase().includes(searchLower);
      const matchesBusinessType = quote.businessType && quote.businessType.toLowerCase().includes(searchLower);
      const matchesSubclass = quote.subclass && quote.subclass.toLowerCase().includes(searchLower);
      
      return matchesProposalNo || matchesFullName || matchesFirstName || matchesLastName ||
             matchesEmail || matchesPhone || matchesBusinessType || matchesSubclass;
    });
  }, [quoteOptions, searchInput]);

  const isLoading = reduxLoading?.loading?.fetchProposals || reduxLoading?.loading?.fetchProposalReport || isNavigating || false;

  // Custom styles for the select
  const customStyles = {
    menuPortal: (base) => ({ ...base, zIndex: 9999 }),
    menu: (base) => ({ 
      ...base, 
      minWidth: 1100,
      maxWidth: 1200,
      width: "auto",
    }),
    option: (base) => ({ 
      ...base, 
      padding: "0",
      cursor: "pointer",
    }),
    control: (base) => ({
      ...base,
      borderColor: "#e2e8f0",
      "&:hover": {
        borderColor: "#cbd5e1",
      },
    }),
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-2 h-8 bg-indigo-600 rounded-full"></div>
          <h1 className="text-2xl font-semibold text-gray-800">
            Convert Quotations to Policy
          </h1>
        </div>

        {/* Search Section */}
        <div className="mb-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Search and Select Quotation
          </label>
          <p className="text-sm text-gray-500 mb-3">
            Search by proposal number, customer name.
          </p>
          <CreatableSelect
            isClearable
            isLoading={isLoading}
            options={filteredOptions}
            value={null}
            onChange={handleQuoteSelect}
            onInputChange={(inputValue) => {
              setSearchInput(inputValue || "");
            }}
            onCreateOption={handleCreateOption}
            placeholder="Type proposal number, name (min. 4 characters)..."
            classNamePrefix="react-select"
            components={{ MenuList, Option }}
            styles={customStyles}
            menuPortalTarget={document.body}
            menuPosition="fixed"
            getOptionLabel={(option) => `${option.proposalNo} - ${option.clientName}`}
            getOptionValue={(option) => option.proposalNo}
            noOptionsMessage={({ inputValue }) => {
              if (!inputValue || inputValue.length < 2) {
                return "Type at least 2 characters to search...";
              }
              if (isLoading) {
                return "Searching...";
              }
              return "No quotations found. Try searching by proposal number, name, email, or phone.";
            }}
          />
        </div>

       

        {/* Info Card */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
            </div>
               <div>
              <h3 className="text-sm font-medium text-blue-800">How to Convert</h3>
              <p className="text-sm text-blue-700 mt-1">
                Search for a quotation by proposal number or customer name, then click on it from the dropdown. 
                You'll be taken to the quotation details page where you can review and convert to policy.
              </p>
              <ul className="mt-2 text-sm text-blue-600 list-disc list-inside">
                <li>Type at least 4 characters to start searching</li>
                <li>You can search by proposal number or customer name</li>
                <li>Click on any search result to go to the quotation details</li>
                <li>From there, click "Convert to Policy" to complete the conversion</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConvertQuotes;