//@ts-nocheck
import { useEffect, useState } from "react";
import ClaimsNotificationsList from "../../components/claims/ClaimsNotificationsList";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getAllRisks } from "../../features/reducers/adminReducers/riskSlice";
import type { AppDispatch, RootState } from "@/features/store";
import { useDispatch, useSelector } from "react-redux";
import { useParams } from "react-router-dom";

const ClaimsNotifications = () => {
    const dispatch = useDispatch<AppDispatch>();
    const { risks } = useSelector((state: RootState) => state.risks);
    const { riskID: riskIDParam } = useParams<{ riskID?: string }>();
    const riskID = riskIDParam ?? null;

    useEffect(() => {
        dispatch(getAllRisks({ pageNumber: 1, pageSize: 100 }) as any);
    }, [dispatch]);

    const tab = (() => {
        if (!riskID) {
            return { title: "All", content: <ClaimsNotificationsList businessId={null} heading="Claims Notifications" /> };
        }
        const risk = risks.find((r) => String(r.riskID) === String(riskID));
        if (risk) {
            return { title: risk.riskName, content: <ClaimsNotificationsList businessId={risk.riskID} heading={`${risk.riskName} Claims Notification`} /> };
        }
        return { title: "All", content: <ClaimsNotificationsList businessId={null} heading="Claims Notifications" /> };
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

export default ClaimsNotifications;
