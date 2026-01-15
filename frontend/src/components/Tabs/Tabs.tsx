import { useState } from "react"
import TabsContext from "./TabsContext"

interface TabsProps {
	children: React.ReactNode
	defaultTab: string
}
const Tabs = ({ children, defaultTab }: TabsProps) => {
	const [activeTab, setActiveTab] = useState<string>(defaultTab)

	return (
		<TabsContext.Provider value={{ activeTab, setActiveTab }}>
			<div className="row flex-spaces tabs margin-top-small">{children}</div>
		</TabsContext.Provider>
	)
}

export default Tabs
