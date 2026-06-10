//@ts-nocheck
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import type { RootState } from "@/features/store";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ClaimsReservedList from "../../components/claims/ClaimsReservedList";

const ClaimsReserved = () => {
    const dispatch = useDispatch();
    const { risks } = useSelector((state: RootState) => state.risks);
    const { riskID: riskIDParam } = useParams<{ riskID?: string }>();
    const riskID = riskIDParam ?? null;

    useEffect(() => {
        dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any);
    }, [dispatch]);

    const tab = (() => {
        if (!riskID) {
            return { title: "All", content: <ClaimsReservedList businessId={null} heading="Registered Claims" /> };
        }
        const risk = risks.find((r) => String(r.riskID) === String(riskID));
        if (risk) {
            return { title: risk.riskName, content: <ClaimsReservedList businessId={risk.riskID} heading={`${risk.riskName} Registered Claims`} /> };
        }
        return { title: "All", content: <ClaimsReservedList businessId={null} heading="Registered Claims" /> };
    })();

    const [activeTab, setActiveTab] = useState<string | undefined>(undefined);

    useEffect(() => {
        if (tab) setActiveTab(tab.title);
    }, [tab.title]);

    return (
        <div className="max-w-[1400px] mx-auto mb-10">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="w-full flex flex-wrap">
                    <TabsTrigger value={tab.title} className="flex-1 min-w-[100px] hover:bg-neutral-200">
                        {tab.title}
                    </TabsTrigger>
                </TabsList>
                <TabsContent value={tab.title}>
                    {tab.content}
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default ClaimsReserved;
